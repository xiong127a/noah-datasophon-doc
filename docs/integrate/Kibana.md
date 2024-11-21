
### 1、构建kibana压缩包

**下载kibana安装包，需要与elasticsearch版本完全一致：**[https://www.elastic.co/cn/downloads/kibana](https://www.elastic.co/cn/downloads/kibana)

```shell
## 解压安装包 kibana-7.16.2-linux-aarch64.tar.gz 
tar -zxvf kibana-7.16.2-linux-aarch64.tar.gz
## 修改目录名
mv  kibana-7.16.2-linux-aarch64 kibana-7.16.2
cd kibana-7.16.2
## 创建控制脚本control_kibana.sh
touch control_kibana.sh
## 创建pid和logs目录
mkdir pid logs
```

**创建好的编排目录格式如下：**
![img.png](img/datasophon集成kibana/img.png)


**编写 control_kibana.sh**

```shell
#!/bin/bash

# Licensed to the Apache Software Foundation (ASF) under one or more
# contributor license agreements. See the NOTICE file distributed with
# this work for additional information regarding copyright ownership.
# The ASF licenses this file to You under the Apache License, Version 2.0
# (the "License"); you may not use this file except in compliance with
# the License. You may obtain a copy of the License at
# http://www.apache.org/licenses/LICENSE-2.0
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
usage="Usage: control_kibana (start|stop|restart|status) <command>"

if [ $# -le 1 ]; then
    echo $usage
    exit 1
fi

startStop=$1
shift
cmd=$1


SH_DIR=$(dirname \$0)


export LOG_DIR=$SH_DIR/logs
export PID_DIR=$SH_DIR/pid

export HOSTNAME=$(hostname)

log=$LOG_DIR/$cmd-$HOSTNAME.log
pid=$PID_DIR/$cmd.pid
echo "Log file path: $log"
echo "PID file path: $pid"

# Create directories if they don't exist
if [ ! -d "$LOG_DIR" ]; then
    mkdir -p $LOG_DIR
fi
if [ ! -d "$PID_DIR" ]; then
    mkdir -p $PID_DIR
fi

# Start Kibana
start() {
    if [ -f $pid ]; then
        echo "$cmd is already running."
        exit 1
    fi
    echo "Starting $cmd..."
    nohup $SH_DIR/bin/kibana > $log 2>&1 &  # Modify path if needed
    echo $! > $pid  # Save the PID of the Kibana process
    echo "$cmd started."
}

# Stop Kibana
stop() {
    if [ -f $pid ]; then
        TARGET_PID=$(cat $pid)
        if kill -0 $TARGET_PID > /dev/null 2>&1; then
            echo "Stopping $cmd..."
            kill $TARGET_PID
            sleep 3s
            if kill -0 $TARGET_PID > /dev/null 2>&1; then
                echo "$cmd did not stop gracefully after 3 seconds: killing with kill -9"
                kill -9 $TARGET_PID
            fi
            rm -f $pid
            echo "$cmd stopped."
        else
            echo "No running $cmd to stop."
        fi
    else
        echo "$cmd is not running."
    fi
}

# Check the status of Kibana
status() {
    if [ -f $pid ]; then
        TARGET_PID=$(cat $pid)
        if kill -0 $TARGET_PID > /dev/null 2>&1; then
            echo "$cmd is running."
        else
            echo "$cmd is not running, but pid file exists."
            exit 1
        fi
    else
        echo "$cmd is not running. No pid file found."
        exit 1
    fi
}

# Restart Kibana
restart() {
    stop
    sleep 2s
    start
}

# Handle the passed arguments
case $startStop in
    start)
        start
        ;;
    stop)
        stop
        ;;
    restart)
        restart
        ;;
    status)
        status
        ;;
    *)
        echo $usage
        exit 1
        ;;
esac

echo "End $startStop $cmd."

```

**制作kibana安装包**

```shell

tar -zcvf kibana-7.16.2.tar.gz kibana-7.16.2
md5sum kibana-7.16.2.tar.gz|awk '{print $1}' > kibana-7.16.2.tar.gz.md5
```

**将安装包拷贝到api节点对应目录**

```shell
cp -r kibana-7.16.2.tar.gz kibana-7.16.2.tar.gz.md5 /opt/datasophon/DDP/packages/
```

### 2、创建kibana配置文件

```shell
cd /opt/apps/datasophon-manager-1.2.1/conf/meta/DDP-1.2.1
mkdir KIBANA
cd KIBANA
touch service_ddl.json
```

```shell
{
    "name": "KIBANA",
    "label": "Kibana",
    "description": "一个开源的分析和可视化平台",
    "version": "7.16.2",
    "sortNum": 12,
    "dependencies": [

    ],
    "packageName": "kibana-7.16.2.tar.gz",
    "decompressPackageName": "kibana-7.16.2",
    "roles": [
        {
            "name": "KibanaServer",
            "label": "KibanaServer",
            "roleType": "master",
            "cardinality": "1",
            "logFile": "logs/kibana-${host}.log",
            "runAs": {
                "user": "kibana",
                "group": "kibana"
            },
            "startRunner": {
                "timeout": "60",
                "program": "control_kibana.sh",
                "args": [
                    "start",
                    "kibana"
                ]
            },
            "stopRunner": {
                "timeout": "60",
                "program": "control_kibana.sh",
                "args": [
                    "stop",
                    "kibana"
                ]
            },
            "statusRunner": {
                "timeout": "60",
                "program": "control_kibana.sh",
                "args": [
                    "status",
                    "kibana"
                ]
            },
            "externalLink": {
              "name": "Kibana Home",
              "label": "Kibana Home",
              "url": "http://${host}:${kibanaPort}"
            }
        }
    ],
    "configWriter": {
        "generators": [
            {
                "filename": "kibana.yml",
                "configFormat": "properties3",
                "outputDirectory": "config",
                "includeParams": [
                    "server.port",
                    "server.host",
                    "elasticsearch.hosts",
                    "custom.kibana.yml"
                ]
            }
        ]
    },
    "parameters": [
        {
            "name": "server.port",
            "label": "服务端口",
            "description": "服务端口",
            "required": true,
            "type": "input",
            "value": "5601",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "5601"
        },
        {
            "name": "server.host",
            "label": "访问地址",
            "description": "访问地址",
            "required": true,
            "type": "input",
            "value": "${host}",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "${host}"
        },
        {
            "name": "elasticsearch.hosts",
            "label": "elasticsearch地址",
            "description": "",
            "separator": ",",
            "open": "[",
            "close": "]",
            "required": true,
            "type": "multiple",
            "value": " ",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "${host}"
        },
        {
            "name": "custom.kibana.yml",
            "label": "自定义配置kibana.yml",
            "description": "自定义配置",
            "configType": "custom",
            "required": false,
            "type": "multipleWithKey",
            "value": [

            ],
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": ""
        }
    ]
}
```

### 3、重启datasophon

**各节点worker重启**

```shell
sh /opt/datasophon/datasophon-worker/bin/datasophon-worker.sh restart worker
```

**主节点重启api**

```shell
sh /opt/apps/datasophon-manager-1.2.1/bin/datasophon-api.sh restart api
```

**此时可以看到mysql元数据库中 **t_ddh_frame_service 和 t_ddh_frame_service_role 两个表已经添加了kibana的元数据。

### 4、安装

**安装配置样例**

![img.png](img/datasophon集成kibana/img1.png)

