---
id: hadoop3分布式离线搭建
sidebar_position: 2
title: hadoop3分布式离线搭建
tags:
  - hadoop3分布式离线搭建
---
## 一、准备工作

### 1、配置hostname

**vim /etc/hostname**

```shell
hadoop1
```

**三台机器，修改hostname分别为hadoop1 hadoop2 hadoop3**

**各自配置hosts**

**vim /etc/hosts**

```shell
192.168.1.54 hadoop1
192.168.1.55 hadoop2
192.168.1.56 hadoop3
```

### 2、3台关闭防火墙

```shell
systemctl stop firewalld
systemctl disable firewalld.service
```

### 3、3台各自创建hadoop用户

```shell
useradd hadoop
passwd hadoop
```

**配置sudo权限**

**vim **/etc/sudoers

**wheel下面添加一行**

```shell
## Allows people in group wheel to run all commands
%wheel ALL=(ALL) ALL
hadoop ALL=(ALL) NOPASSWD:ALL
```

## 二、安装hadoop

**安装包下载：**

[https://archive.apache.org/dist/hadoop/common/hadoop-3.1.3/](https://archive.apache.org/dist/hadoop/common/hadoop-3.1.3/)

### 1、解压安装包

```shell
mkdir /opt/soft
tar -zxvf hadoop-3.1.3.tar.gz -C /opt/apps/hadoop
```

### 2、添加环境变量

**vim /etc/profile**

```shell
#JAVA_HOME
export JAVA_HOME=/opt/apps/jdk1.8.0_101
export CLASSPATH=$CLASSPATH:$JAVA_HOME/lib:$JAVA_HOME/jre/lib
export PATH=$JAVA_HOME/bin:$JAVA_HOME/jre/bin:$PATH:$HOME/bin

#HADOOP_HOME
export HADOOP_HOME=/opt/apps/hadoop/hadoop-3.1.3
export PATH=$PATH:$HADOOP_HOME/bin
export PATH=$PATH:$HADOOP_HOME/sbin
```

**source /etc/profile**

**测试**

```shell
hadoop version
```

### 3、配置3台机器ssh免密

**hadoop1:**

```shell
su - hadoop
cd /home/hadoop/.ssh
ssh-keygen -t rsa
# 三次回车
# 拷贝公钥到目标机器
ssh-copy-id hadoop2
ssh-copy-id hadoop3
```

**各自执行一次**

### 4、分发脚本

**vim /home/hadoop/bin/xsync**

```shell
#!/bin/bash

# 判断参数个数
if [ $# -lt 1 ]; then
    echo "Not Enough Arguments!"
    exit 1
fi

# 遍历集群所有机器
for host in hadoop1 hadoop2 hadoop3; do
    echo "==================== $host ===================="

    # 遍历所有目录，挨个发送
    for file in "$@"; do
        # 判断文件是否存在
        if [ -e "$file" ]; then
            # 获取父目录
            pdir=$(cd -P "$(dirname "$file")" || exit; pwd)
            # 获取当前文件的名称
            fname=$(basename "$file")

            # 在远程主机上创建目录（如果不存在）
            ssh "$host" "mkdir -p $pdir"

            # 使用 rsync 同步文件
            rsync -av "$pdir/$fname" "$host:$pdir"
        else
            echo "$file does not exist!"
        fi
    done
done
```

```shell
chmod 755 xsync
sudo cp ./xsync /bin/
```

### 5、分发安装包

```shell
xsync /opt/apps/hadoop
```

**hadoop2 hadoop3机器分别配置环境变量**

### 6、集群规划

|          | **hadoop1**          | **hadoop2**                    | **hadoop3**                   |
| ---------- | ---------------------- | -------------------------------- | ------------------------------- |
| **HDFS** | **NameNode**DataNode | **DataNode**                   | **SecondaryNameNode**DataNode |
| **YARN** | **NodeManager**      | **ResourceManager**NodeManager | **NodeManager**               |

### 7、修改core-site.xml

```shell
<configuration>
    <!-- 指定 NameNode 的地址 -->
    <property>
        <name>fs.defaultFS</name>
        <value>hdfs://hadoop1:8020</value>
    </property>

    <!-- 指定 hadoop 数据的存储目录 -->
    <property>
        <name>hadoop.tmp.dir</name>
        <value>/opt/apps/hadoop/hadoop-3.1.3/data</value>
    </property>

    <!-- 配置 HDFS 网页登录使用的静态用户为 hadoop -->
    <property>
        <name>hadoop.http.staticuser</name>
        <value>hadoop</value>
    </property>
</configuration>
```

### 8、修改hdfs-site.xml

```shell
<configuration>
    <!-- nn web 端访问地址-->
    <property>
        <name>dfs.namenode.http-address</name>
        <value>hadoop1:9870</value>
    </property>

    <!-- 2nn web 端访问地址-->
    <property>
        <name>dfs.namenode.secondary.http-address</name>
        <value>hadoop3:9868</value>
    </property>
</configuration>
```

### 9、修改yarn-site.xml

```shell
<configuration>
    <!-- Site specific YARN configuration properties -->

    <!-- 指定 MR 走 shuffle -->
    <property>
        <name>yarn.nodemanager.aux-services</name>
        <value>mapreduce_shuffle</value>
    </property>

    <!-- 指定 ResourceManager 的地址 -->
    <property>
        <name>yarn.resourcemanager.hostname</name>
        <value>hadoop2</value>
    </property>

    <!-- 环境变量的继承 -->
    <property>
        <name>yarn.nodemanager.env-whitelist</name>
        <value>JAVA_HOME,HADOOP_COMMON_HOME,HADOOP_HDFS_HOME,HADOOP_CONF_DIR,CLASSPATH_PREPEND_DISTCACHE,HADOOP_YARN_HOME,HADOOP_MAPRED_HOME</value>
    </property>

    <!-- 开启日志聚集功能 -->
    <property>
        <name>yarn.log-aggregation-enable</name>
        <value>true</value>
    </property>

    <!-- 设置日志聚集服务器地址 -->
    <property>
        <name>yarn.log.server.url</name>
        <value>http://hadoop1:19888/jobhistory/logs</value>
    </property>

    <!-- 设置日志保留时间为 7 天 -->
    <property>
        <name>yarn.log-aggregation.retain-seconds</name>
        <value>604800</value>
    </property>

    <!--是否启动一个线程检查每个任务正使用的物理内存量，如果任务超出分配值，则直接将其杀掉，默认是 true -->
    <property>
        <name>yarn.nodemanager.pmem-check-enabled</name>
        <value>false</value>
    </property>

    <!--是否启动一个线程检查每个任务正使用的虚拟内存量，如果任务超出分配值，则直接将其杀掉，默认是 true -->
    <property>
        <name>yarn.nodemanager.vmem-check-enabled</name>
        <value>false</value>
    </property>
</configuration>
```

### 10、修改mapred-site.xml

```shell
<configuration>
    <!-- 指定 MapReduce 程序运行在 Yarn 上 -->
    <property>
        <name>mapreduce.framework.name</name>
        <value>yarn</value>
    </property>

    <!-- 历史服务器端地址 -->
    <property>
        <name>mapreduce.jobhistory.address</name>
        <value>hadoop1:10020</value>
    </property>

    <!-- 历史服务器 web 端地址 -->
    <property>
        <name>mapreduce.jobhistory.webapp.address</name>
        <value>hadoop1:19888</value>
    </property>
</configuration>
```

### 11、修改workers

```shell
hadoop1
hadoop2
hadoop3
```

### 12、配置hadoop java环境变量

**vim /opt/apps/hadoop/hadoop-3.1.3/etc/hadoop/hadoop-env.sh**

### 13、分发修改后的配置文件

```shell
xsync /opt/apps/hadoop/hadoop-3.1.3/etc/hadoop
```

### 14、启动方式

##### 整体启动hdfs

```shell
sbin/start-dfs.sh | stop-dfs.sh
```

##### 整体启动yarn

```shell
sbin/start-yarn.sh | stop-yarn.sh
```

##### 分别启动/停止 HDFS 组件

```shell
hdfs --daemon start/stop namenode/datanode/secondarynamenode
```

##### 分别启停yarn

```shell
yarn --daemon start/stop resourcemanager/nodemanager
```

##### 整体启动脚本

**vim  /home/hadoop/bin/start-hadoopAll.sh**

```shell
#!/bin/bash

if [ $# -lt 1 ]; then
    echo "No Args Input..."
    exit
fi

case $1 in
    "start")
        echo "=================== 启动 hadoop 集群 ==================="
        echo "--------------- 启动 hdfs ---------------"
        ssh hadoop1 "/opt/apps/hadoop/hadoop-3.1.3/sbin/start-dfs.sh"
        echo "--------------- 启动 yarn ---------------"
        ssh hadoop2 "/opt/apps/hadoop/hadoop-3.1.3/sbin/start-yarn.sh"
        echo "--------------- 启动 historyserver ---------------"
        ssh hadoop1 "/opt/apps/hadoop/hadoop-3.1.3/bin/mapred --daemon start historyserver"
        ;;
    "stop")
        echo "=================== 关闭 hadoop 集群 ==================="
        echo "--------------- 关闭 historyserver ---------------"
        ssh hadoop1 "/opt/apps/hadoop/hadoop-3.1.3/bin/mapred --daemon stop historyserver"
        echo "--------------- 关闭 yarn ---------------"
        ssh hadoop2 "/opt/apps/hadoop/hadoop-3.1.3/sbin/stop-yarn.sh"
        echo "--------------- 关闭 hdfs ---------------"
        ssh hadoop3 "/opt/apps/hadoop/hadoop-3.1.3/sbin/stop-dfs.sh"
        ;;
    *)
        echo "Input Args Error..."
        ;;
esac
```

**./start-hadoopAll.sh start/stop**

### 15、各访问地址

**NameNode：**[http://hadoop1:9870](http://hadoop1:9870)

**ResourceManager：**[http://hadoop2:8088](http://hadoop2:8088)

**JobHistory：**[http://hadoop1:19888/jobhistory](http://hadoop1:19888/jobhistory)
