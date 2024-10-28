---
id: nebulagraph
sidebar_position: 2
title: nebulagraph
tags:
  - nebulagraph
---
### 1、构建压缩包

##### 官方下载安装包 **nebula-graph-3.8.0.el7.x86_64.tar.gz
##### 官方下载安装包 **nebula-graph-studio-3.10.0.x86_64.tar.gz


```shell
tar -xf nebula-graph-3.8.0.el7.x86_64.tar.gz
mv nebula-graph-3.8.0.el7.x86_64 nebula-graph-3.8.0
cd nebula-graph-3.8.0/script
vim nebula.service
# 138行下面插入 用于判断状态
exit 1
```
```shell
cd ..
# 将studio解压到目录下
cp ~/nebula-graph-studio-3.10.0.x86_64.tar.gz .
tar -xf nebula-graph-studio-3.10.0.x86_64.tar.gz
mv nebula-graph-studio-3.10.0.x86_64 nebula-graph-studio
rm -rf nebula-graph-studio-3.10.0.x86_64.tar.gz
cd script
vim studio.service
```

**studio.service**
```shell
#!/bin/bash

start(){
    echo "Starting nebula-graph-studio..."
    cd /opt/datasophon/nebulagraph/nebula-graph-studio/
    mkdir logs
    nohup ./server > logs/server.log 2>&1 &
    echo "Studio started successfully."

}

stop(){
    echo "Stopping nebula-graph-studio..."
    kill $(lsof -t -i :7001)
    echo "Studio stoped successfully."
}


status(){

    if [[ $(lsof -t -i :7001) > 0 ]];then
        echo "running";
    else
       echo "stoped";
       exit 1;
    fi


}


case $1 in
    start)
        start
        ;;
    stop)
        stop
        ;;
    status)
        status
        ;;
    *)
        echo "Usage: $0 {start|stop|status}"
        exit 1
        ;;
esac
```
```shell
chmod +x studio.service
cd ../..
tar -zcf nebula-graph-3.8.0.tar.gz nebula-graph-3.8.0
echo $(md5sum nebula-graph-3.8.0.tar.gz | awk '{print $1}') > nebula-graph-3.8.0.tar.gz.md5

```
将安装包和md5文件拷贝至/opt/datasophon/DDP/packages/

### 2、配置元数据文件

```shell
cd /opt/apps/datasophon-manager-1.2.0/conf/meta/DDP-1.2.0
mkdir NEBULAGRAPH
touch service_ddl.json
touch nebula-metad.flt
touch nebula-graphd.flt
touch nebula-storaged.flt
```

**将下面4个文件放进去**

**servcie_ddl.json：**

```shell
{
    "name": "NEBULAGRAPH",
    "label": "NebulaGraph",
    "description": "开源分布式图数据库,万亿级数据,毫秒级延时",
    "version": "3.8.0",
    "sortNum": 40,
    "dependencies": [

    ],
    "packageName": "nebula-graph-3.8.0.tar.gz",
    "decompressPackageName": "nebula-graph-3.8.0",
    "roles": [
        {
            "name": "Meta",
            "label": "Meta",
            "roleType": "master",
            "cardinality": "1+",
            "logFile": "logs/nebula-metad.INFO",
            "jmxPort": 19559,
            "startRunner": {
                "timeout": "1200",
                "program": "scripts/nebula.service",
                "args": [
                    "start",
                    "metad"
                ]
            },
            "stopRunner": {
                "timeout": "1200",
                "program": "scripts/nebula.service",
                "args": [
                    "stop",
                    "metad"
                ]
            },
            "statusRunner": {
                "timeout": "120",
                "program": "scripts/nebula.service",
                "args": [
                    "status",
                    "metad"
                ]
            }
        },
        {
            "name": "Graph",
            "label": "Graph",
            "roleType": "worker",
            "cardinality": "1+",
            "logFile": "logs/nebula-graphd.INFO",
            "jmxPort": 19669,
            "startRunner": {
                "timeout": "1200",
                "program": "scripts/nebula.service",
                "args": [
                    "start",
                    "graphd"
                ]
            },
            "stopRunner": {
                "timeout": "1200",
                "program": "scripts/nebula.service",
                "args": [
                    "stop",
                    "graphd"
                ]
            },
            "statusRunner": {
                "timeout": "120",
                "program": "scripts/nebula.service",
                "args": [
                    "status",
                    "graphd"
                ]
            }
        },
        {
            "name": "Storage",
            "label": "Storage",
            "roleType": "worker",
            "cardinality": "1+",
            "logFile": "logs/nebula-storaged.INFO",
            "jmxPort": 19779,
            "startRunner": {
                "timeout": "1200",
                "program": "scripts/nebula.service",
                "args": [
                    "start",
                    "storaged"
                ]
            },
            "stopRunner": {
                "timeout": "1200",
                "program": "scripts/nebula.service",
                "args": [
                    "stop",
                    "storaged"
                ]
            },
            "statusRunner": {
                "timeout": "120",
                "program": "scripts/nebula.service",
                "args": [
                    "status",
                    "storaged"
                ]
            }
        },
        {
            "name": "Studio",
            "label": "Studio",
            "roleType": "worker",
            "cardinality": "1",
            "logFile": "nebula-graph-studio/logs/access.log",
            "startRunner": {
                "timeout": "1200",
                "program": "scripts/studio.service",
                "args": [
                    "start"
                ]
            },
            "stopRunner": {
                "timeout": "1200",
                "program": "scripts/studio.service",
                "args": [
                    "stop"
                ]
            },
            "statusRunner": {
                "timeout": "120",
                "program": "scripts/studio.service",
                "args": [
                    "status"
                ]
            },
            "externalLink": {
                "name": "NebulaGraph Studio UI",
                "label": "Studio UI",
                "url": "http://${host}:7001"
            }
        }
    ],
    "configWriter": {
        "generators": [
            {
                "filename": "nebula-metad.conf",
                "configFormat": "custom",
                "templateName": "nebula-metad.ftl",
                "outputDirectory": "etc",
                "includeParams": [
                    "metaServerAddrs",
                    "metaPort",
                    "localIp",
                    "metaDataPath",
                    "logDir",
                    "custom.metad.conf"
                ]
            },
            {
                "filename": "nebula-graphd.conf",
                "configFormat": "custom",
                "outputDirectory": "etc",
                "templateName": "nebula-graphd.ftl",
                "includeParams": [
                    "metaServerAddrs",
                    "graphPort",
                    "maxAllowedQuerySize",
                    "localIp",
                    "logDir",
                    "graphNumMaxConnections",
                    "graphNumWorkerThreads",
                    "enableAuthorize",
                    "authType",
                    "systemMemoryHighWatermarkRatio",
                    "udfPath",
                    "enableDataBalance",
                    "maxSessionsPerIpPerUser",
                    "graphMemoryTrackerLimitRatio",
                    "graphMemoryTrackerUntrackedReservedMemoryMb",
                    "graphMemoryPurgeEnabled",
                    "graphMemoryPurgeIntervalSeconds",
                    "maxJobSize",
                    "minBatchSize",
                    "optimizeAppendvertices",
                    "pathBatchSize",
                    "custom.graphd.conf"
                ]
            },
            {
                "filename": "nebula-storaged.conf",
                "configFormat": "custom",
                "templateName": "nebula-storaged.ftl",
                "outputDirectory": "etc",
                "includeParams": [
                    "metaServerAddrs",
                    "storagePort",
                    "localIp",
                    "logDir",
                    "storageDataPath",
                    "minimumReservedBytes",
                    "engineType",
                    "rocksdbBatchSize",
                    "rocksdbBlockCache",
                    "rocksdbCompression",
                    "rocksdbCompressionPerLevel",
                    "rocksdbDbOptions",
                    "rocksdbColumnFamilyOptions",
                    "rocksdbBlockBasedTableOptions",
                    "numIoThreads",
                    "storageNumMaxConnections",
                    "storageNumWorkerThreads",
                    "maxConcurrentSubtasks",
                    "storageMemoryTrackerLimitRatio",
                    "storageMemoryTrackerUntrackedReservedMemoryMb",
                    "storageMemoryPurgeEnabled",
                    "storageMemoryPurgeIntervalSeconds",
                    "custom.storaged.conf"
                ]
            }
        ]
    },
    "parameters": [
        {
            "name": "metaServerAddrs",
            "label": "Meta服务的地址",
            "description": "全部 Meta 服务的 IP（或主机名）和端口。多个 Meta 服务用英文逗号（,）分隔。",
            "required": true,
             "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "127.0.0.1:9559"
        },
        {
            "name": "metaPort",
            "label": "服务的 RPC 守护进程监听端口",
            "description": "服务的 RPC 守护进程监听端口",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 9559
        },
        {
            "name": "graphPort",
            "label": "服务的 RPC 守护进程监听端口",
            "description": "服务的 RPC 守护进程监听端口",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 9669
        },
        {
            "name": "storagePort",
            "label": "服务的 RPC 守护进程监听端口",
            "description": "服务的 RPC 守护进程监听端口",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 9779
        },
        {
            "name": "metaDataPath",
            "label": "数据存储路径",
            "description": "数据存储路径",
            "configType": "map",
            "required": true,
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "data/meta"
        },
         {
            "name": "localIp",
            "label": "本地IP",
            "description": "本地IP",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "${localIp}",
            "configurableInWizard": true,
            "hidden": true,
            "defaultValue": "${localIp}"
        },
          {
            "name": "storageDataPath",
            "label": "数据存储路径",
            "description": "数据存储路径",
            "configType": "map",
            "required": true,
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "data/storage"
        },
        {
            "name": "logDir",
            "label": "服务日志的目录",
            "description": "服务日志的目录，建议和数据保存在不同硬盘",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "logs"
        },
        {
            "name": "maxAllowedQuerySize",
            "label": "最大查询语句长度",
            "description": "最大查询语句长度。单位：字节。",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "unit": "byte",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "4194304"
        },
        {
            "name": "graphNumMaxConnections",
            "label": "graph所有网络线程的最大活动连接数",
            "description": "storage所有网络线程的最大活动连接数，0表示没有限制。每个网络线程的最大连接数=num_max_connections/num_netio_threads。",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "0"
        },
         {
            "name": "storageNumMaxConnections",
            "label": "storage所有网络线程的最大活动连接数",
            "description": "storage所有网络线程的最大活动连接数，0表示没有限制。每个网络线程的最大连接数=num_max_connections/num_netio_threads。",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "0"
        },
        {
            "name": "graphNumWorkerThreads",
            "label": "graph执行用户查询的线程数",
            "description": "graph执行用户查询的线程数。0表示 CPU 核数。",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 0
        },
           {
            "name": "storageNumWorkerThreads",
            "label": "storage执行用户查询的线程数",
            "description": "storage执行用户查询的线程数。0表示 CPU 核数。",
            "required": true,
            "configType": "map",
            "type": "input",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 0
        },
        {
            "name": "authType",
            "label": "用户登录的身份验证方式。",
            "description": "用户登录的身份验证方式。取值为password、ldap、cloud。",
            "required": true,
            "configType": "map",
            "type": "select",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "password",
            "selectValue" : ["password", "ldap","cloud"]
        },
        {
            "name": "enableAuthorize",
            "label": "用户登录时是否进行身份验证。",
            "description": "用户登录时是否进行身份验证。",
            "type": "switch",
            "required": true,
            "configType": "map",
            "value": false,
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": false
        },
        {
            "name": "systemMemoryHighWatermarkRatio",
            "label": "内存高水位报警机制的触发阈值。",
            "description": "内存高水位报警机制的触发阈值。系统内存占用率高于该值会触发报警机制，NebulaGraph 会停止接受查询。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 0.8
        },
        {
            "name": "udfPath",
            "label": "设置udf文件的路径",
            "description": "设置udf文件的路径",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "/home/nebula/dev/nebula/udf/"
        },
        {
            "name": "enableDataBalance",
            "label": "是否开启均衡分片功能。",
            "description": "是否开启均衡分片功能。仅当enable_experimental_feature为true时生效。",
            "type": "switch",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": true
        },
        {
            "name": "maxSessionsPerIpPerUser",
            "label": "相同用户和 IP 地址可以创建的最大活跃会话数。",
            "description": "相同用户和 IP 地址可以创建的最大活跃会话数。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 300
        },
        {
            "name": "storageMemoryTrackerLimitRatio",
            "label": "storage可用内存的百分比。",
            "description": "取值可设置为：(0, 1]、2、3。设置该参数时请确保system_memory_high_watermark_ratio的值不为1，否则该参数的值不生效。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 0.8
        },
          {
            "name": "graphMemoryTrackerLimitRatio",
            "label": "graph可用内存的百分比。",
            "description": "取值可设置为：(0, 1]、2、3。设置该参数时请确保system_memory_high_watermark_ratio的值不为1，否则该参数的值不生效。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 0.8
        },
        {
            "name": "graphMemoryTrackerUntrackedReservedMemoryMb",
            "label": "graph保留内存的大小，单位：MB。",
            "description": "graph保留内存的大小，单位：MB。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 50
        },
           {
            "name": "storageMemoryTrackerUntrackedReservedMemoryMb",
            "label": "storage保留内存的大小，单位：MB。",
            "description": "storage保留内存的大小，单位：MB。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 50
        },
        {
            "name": "graphMemoryPurgeEnabled",
            "label": "graph是否定期开启内存清理功能。",
            "description": "graph是否定期开启内存清理功能。当值为true时，会定期清理内存。",
            "type": "switch",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": true
        },
           {
            "name": "storageMemoryPurgeEnabled",
            "label": "storage是否定期开启内存清理功能。",
            "description": "storage是否定期开启内存清理功能。当值为true时，会定期清理内存。",
            "type": "switch",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": true
        },
        {
            "name": "graphMemoryPurgeIntervalSeconds",
            "label": "graph内存清理的时间间隔，单位：秒。",
            "description": "graph内存清理的时间间隔，单位：秒。memory_purge_enabled为true时，该参数生效。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 10
        },
         {
            "name": "storageMemoryPurgeIntervalSeconds",
            "label": "storage内存清理的时间间隔，单位：秒。",
            "description": "storage内存清理的时间间隔，单位：秒。memory_purge_enabled为true时，该参数生效。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 10
        },
        {
            "name": "maxJobSize",
            "label": "最大作业并发数。",
            "description": "最大作业并发数，即查询执行时在可以并发执行的阶段所采用的最大线程数。建议为物理 CPU 核数的一半。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 1
        },
        {
            "name": "minBatchSize",
            "label": "处理数据集的最小批处理大小。",
            "description": "处理数据集的最小批处理大小。仅在max_job_size大于 1 时生效。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 8192
        },
        {
            "name": "optimizeAppendvertices",
            "label": "启用后，执行MATCH语句时不过滤悬挂边。",
            "description": "启用后，执行MATCH语句时不过滤悬挂边。",
            "type": "switch",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": false
        },
        {
            "name": "pathBatchSize",
            "label": "每个线程构建的路径数。\t",
            "description": "每个线程构建的路径数。\t",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 10000
        },
        {
            "name": "minimumReservedBytes",
            "label": "每个数据存储路径的剩余空间最小值，单位：字节。",
            "description": "每个数据存储路径的剩余空间最小值，低于该值时，可能会导致集群数据写入失败。单位：字节。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 268435456
        },
        {
            "name": "engineType",
            "label": "存储引擎类型。\t",
            "description": "存储引擎类型。\t",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "rocksdb"
        },
        {
            "name": "rocksdbBatchSize",
            "label": "批量操作的缓存大小。单位：字节。",
            "description": "批量操作的缓存大小。单位：字节。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 4096
        },
        {
            "name": "rocksdbBlockCache",
            "label": "BlockBasedTable 的默认块缓存大小。单位：兆字节。",
            "description": "BlockBasedTable 的默认块缓存大小。单位：兆字节。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 4
        },
        {
            "name": "rocksdbCompression",
            "label": "压缩算法",
            "description": "压缩算法，可选值：no、snappy、lz4、lz4hc、zlib、bzip2、zstd。",
            "type": "select",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "lz4",
            "selectValue" : ["no", "snappy", "lz4", "lz4hc", "zlib", "bzip2", "zstd"]
        },
        {
            "name": "rocksdbCompressionPerLevel",
            "label": "为不同层级设置不同的压缩算法。",
            "description": "为不同层级设置不同的压缩算法。优先级高于rocksdb_compression。例如no:no:lz4:lz4:snappy:zstd:snappy。",
            "type": "input",
            "required": false,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": ""
        },
        {
            "name": "rocksdbDbOptions",
            "label": "RocksDB database 选项。",
            "description": "RocksDB database 选项。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "{}"
        },
        {
            "name": "rocksdbColumnFamilyOptions",
            "label": "RocksDB column family 选项。",
            "description": "RocksDB column family 选项。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "{\"write_buffer_size\":\"67108864\",\"max_write_buffer_number\":\"4\",\"max_bytes_for_level_base\":\"268435456\"}"
        },
        {
            "name": "rocksdbBlockBasedTableOptions",
            "label": "RocksDB block based table 选项。\t",
            "description": "RocksDB block based table 选项。\t",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": "{\"block_size\":\"8192\"}"
        },
        {
            "name": "numIoThreads",
            "label": "网络 I/O 线程的数量，用于发送 RPC 请求和接收响应。",
            "description": "网络 I/O 线程的数量，用于发送 RPC 请求和接收响应。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 16
        },
        {
            "name": "maxConcurrentSubtasks",
            "label": "TaskManager 并发执行子任务的最大个数。",
            "description": "TaskManager 并发执行子任务的最大个数。",
            "type": "input",
            "required": true,
            "configType": "map",
            "value": "",
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": 10
        },
        {
            "name": "custom.metad.conf",
            "label": "自定义配置metad.conf",
            "description": "自定义配置",
            "configType": "custom",
            "required": false,
            "type": "multipleWithKey",
            "value": [

            ],
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": ""
        },
        {
            "name": "custom.graphd.conf",
            "label": "自定义配置graphd.conf",
            "description": "自定义配置",
            "configType": "custom",
            "required": false,
            "type": "multipleWithKey",
            "value": [

            ],
            "configurableInWizard": true,
            "hidden": false,
            "defaultValue": ""
        },
        {
            "name": "custom.storaged.conf",
            "label": "自定义配置storaged.conf",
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

**nebula-metad.flt：**

```shell
########## basics ##########
# Whether to run as a daemon process
--daemonize=true
# The file to host the process id
--pid_file=pids/nebula-metad.pid

########## logging ##########
# The directory to host logging files
--log_dir=${logDir}
# Log level, 0, 1, 2, 3 for INFO, WARNING, ERROR, FATAL respectively
--minloglevel=0
# Verbose log level, 1, 2, 3, 4, the higher of the level, the more verbose of the logging
--v=0
# Maximum seconds to buffer the log messages
--logbufsecs=0
# Whether to redirect stdout and stderr to separate output files
--redirect_stdout=true
# Destination filename of stdout and stderr, which will also reside in log_dir.
--stdout_log_file=metad-stdout.log
--stderr_log_file=metad-stderr.log
# Copy log messages at or above this level to stderr in addition to logfiles. The numbers of severity levels INFO, WARNING, ERROR, and FATAL are 0, 1, 2, and 3, respectively.
--stderrthreshold=3
# wether logging files' name contain time stamp, If Using logrotate to rotate logging files, than should set it to true.
--timestamp_in_logfile_name=true

########## networking ##########
# Comma separated Meta Server addresses
--meta_server_addrs=${metaServerAddrs}
# Local IP used to identify the nebula-metad process.
# Change it to an address other than loopback if the service is distributed or
# will be accessed remotely.
--local_ip=${localIp}
# Meta daemon listening port
--port=${metaPort}
# HTTP service ip
--ws_ip=0.0.0.0
# HTTP service port
--ws_http_port=19559
# Port to listen on Storage with HTTP protocol, it corresponds to ws_http_port in storage's configuration file
--ws_storage_http_port=19779

########## storage ##########
# Root data path, here should be only single path for metad
--data_path=${metaDataPath}

########## Misc #########
# The default number of parts when a space is created
--default_parts_num=100
# The default replica factor when a space is created
--default_replica_factor=1

--heartbeat_interval_secs=10
--agent_heartbeat_interval_secs=60
```
**nebula-graphd.flt：**
```shell
########## basics ##########
# Whether to run as a daemon process
--daemonize=true
# The file to host the process id
--pid_file=pids/nebula-graphd.pid
# Whether to enable optimizer
--enable_optimizer=true
# The default charset when a space is created
--default_charset=utf8
# The default collate when a space is created
--default_collate=utf8_bin
# Whether to use the configuration obtained from the configuration file
--local_config=true

########## logging ##########
# The directory to host logging files
--log_dir=${logDir}
# Log level, 0, 1, 2, 3 for INFO, WARNING, ERROR, FATAL respectively
--minloglevel=0
# Verbose log level, 1, 2, 3, 4, the higher of the level, the more verbose of the logging
--v=0
# Maximum seconds to buffer the log messages
--logbufsecs=0
# Whether to redirect stdout and stderr to separate output files
--redirect_stdout=true
# Destination filename of stdout and stderr, which will also reside in log_dir.
--stdout_log_file=graphd-stdout.log
--stderr_log_file=graphd-stderr.log
# Copy log messages at or above this level to stderr in addition to logfiles. The numbers of severity levels INFO, WARNING, ERROR, and FATAL are 0, 1, 2, and 3, respectively.
--stderrthreshold=3
# wether logging files' name contain time stamp.
--timestamp_in_logfile_name=true
########## query ##########
# Whether to treat partial success as an error.
# This flag is only used for Read-only access, and Modify access always treats partial success as an error.
--accept_partial_success=false
# Maximum sentence length, unit byte
--max_allowed_query_size=${maxAllowedQuerySize}

########## networking ##########
# Comma separated Meta Server Addresses
--meta_server_addrs=${metaServerAddrs}
# Local IP used to identify the nebula-graphd process.
# Change it to an address other than loopback if the service is distributed or
# will be accessed remotely.
--local_ip=${localIp}
# Network device to listen on
--listen_netdev=any
# Port to listen on
--port=${graphPort}
# To turn on SO_REUSEPORT or not
--reuse_port=false
# Backlog of the listen socket, adjust this together with net.core.somaxconn
--listen_backlog=1024
# The number of seconds Nebula service waits before closing the idle connections
--client_idle_timeout_secs=28800
# The number of seconds before idle sessions expire
# The range should be in [1, 604800]
--session_idle_timeout_secs=28800
# The number of threads to accept incoming connections
--num_accept_threads=1
# The number of networking IO threads, 0 for # of CPU cores
--num_netio_threads=0
# Max active connections for all networking threads. 0 means no limit.
# Max connections for each networking thread = num_max_connections / num_netio_threads
--num_max_connections=${graphNumMaxConnections}
# The number of threads to execute user queries, 0 for # of CPU cores
--num_worker_threads=${graphNumWorkerThreads}
# HTTP service ip
--ws_ip=0.0.0.0
# HTTP service port
--ws_http_port=19669
# storage client timeout
--storage_client_timeout_ms=60000
# slow query threshold in us
--slow_query_threshold_us=200000
# Port to listen on Meta with HTTP protocol, it corresponds to ws_http_port in metad's configuration file
--ws_meta_http_port=19559

########## authentication ##########
# Enable authorization
--enable_authorize=${enableAuthorize}
# User login authentication type, password for nebula authentication, ldap for ldap authentication, cloud for cloud authentication
--auth_type=${authType}

########## memory ##########
# System memory high watermark ratio, cancel the memory checking when the ratio greater than 1.0
--system_memory_high_watermark_ratio=${systemMemoryHighWatermarkRatio}

########## metrics ##########
--enable_space_level_metrics=false

########## experimental feature ##########
# if use experimental features
--enable_experimental_feature=false

# if use balance data feature, only work if enable_experimental_feature is true
--enable_data_balance=${enableDataBalance}

# enable udf, written in c++ only for now
--enable_udf=true

# set the directory where the .so files of udf are stored, when enable_udf is true
--udf_path=${udfPath}

########## session ##########
# Maximum number of sessions that can be created per IP and per user
--max_sessions_per_ip_per_user=${maxSessionsPerIpPerUser}

########## memory tracker ##########
# trackable memory ratio (trackable_memory / (total_memory - untracked_reserved_memory) )
--memory_tracker_limit_ratio=${graphMemoryTrackerLimitRatio}
# untracked reserved memory in Mib
--memory_tracker_untracked_reserved_memory_mb=${graphMemoryTrackerUntrackedReservedMemoryMb}

# enable log memory tracker stats periodically
--memory_tracker_detail_log=false
# log memory tacker stats interval in milliseconds
--memory_tracker_detail_log_interval_ms=60000

# enable memory background purge (if jemalloc is used)
--memory_purge_enabled=${graphMemoryPurgeEnabled}
# memory background purge interval in seconds
--memory_purge_interval_seconds=${graphMemoryPurgeIntervalSeconds}

########## performance optimization ##########
# The max job size in multi job mode
--max_job_size=${maxJobSize}
# The min batch size for handling dataset in multi job mode, only enabled when max_job_size is greater than 1
--min_batch_size=${minBatchSize}
# if true, return directly without go through RPC
--optimize_appendvertices=${optimizeAppendvertices}
# number of paths constructed by each thread
--path_batch_size=${pathBatchSize}
```

**nebula-storaged.flt：**
```shell
########## basics ##########
# Whether to run as a daemon process
--daemonize=true
# The file to host the process id
--pid_file=pids/nebula-storaged.pid
# Whether to use the configuration obtained from the configuration file
--local_config=true

########## logging ##########
# The directory to host logging files
--log_dir=${logDir}
# Log level, 0, 1, 2, 3 for INFO, WARNING, ERROR, FATAL respectively
--minloglevel=0
# Verbose log level, 1, 2, 3, 4, the higher of the level, the more verbose of the logging
--v=0
# Maximum seconds to buffer the log messages
--logbufsecs=0
# Whether to redirect stdout and stderr to separate output files
--redirect_stdout=true
# Destination filename of stdout and stderr, which will also reside in log_dir.
--stdout_log_file=storaged-stdout.log
--stderr_log_file=storaged-stderr.log
# Copy log messages at or above this level to stderr in addition to logfiles. The numbers of severity levels INFO, WARNING, ERROR, and FATAL are 0, 1, 2, and 3, respectively.
--stderrthreshold=3
# Wether logging files' name contain time stamp.
--timestamp_in_logfile_name=true

########## networking ##########
# Comma separated Meta server addresses
--meta_server_addrs=${metaServerAddrs}
# Local IP used to identify the nebula-storaged process.
# Change it to an address other than loopback if the service is distributed or
# will be accessed remotely.
--local_ip=${localIp}
# Storage daemon listening port
--port=${storagePort}
# HTTP service ip
--ws_ip=0.0.0.0
# HTTP service port
--ws_http_port=19779
# heartbeat with meta service
--heartbeat_interval_secs=10

######### Raft #########
# Raft election timeout
--raft_heartbeat_interval_secs=30
# RPC timeout for raft client (ms)
--raft_rpc_timeout_ms=500
## recycle Raft WAL
--wal_ttl=14400

########## Disk ##########
# Root data path. Split by comma. e.g. --data_path=/disk1/path1/,/disk2/path2/
# One path per Rocksdb instance.
--data_path=${storageDataPath}

# Minimum reserved bytes of each data path
--minimum_reserved_bytes=${minimumReservedBytes}

# The default reserved bytes for one batch operation
--rocksdb_batch_size=${rocksdbBatchSize}
# The default block cache size used in BlockBasedTable.
# The unit is MB.
--rocksdb_block_cache=${rocksdbBlockCache}
# The type of storage engine, `rocksdb', `memory', etc.
--engine_type=${engineType}

# Compression algorithm, options: no,snappy,lz4,lz4hc,zlib,bzip2,zstd
# For the sake of binary compatibility, the default value is snappy.
# Recommend to use:
#   * lz4 to gain more CPU performance, with the same compression ratio with snappy
#   * zstd to occupy less disk space
#   * lz4hc for the read-heavy write-light scenario
--rocksdb_compression=${rocksdbCompression}

# Set different compressions for different levels
# For example, if --rocksdb_compression is snappy,
# "no:no:lz4:lz4::zstd" is identical to "no:no:lz4:lz4:snappy:zstd:snappy"
# In order to disable compression for level 0/1, set it to "no:no"
--rocksdb_compression_per_level=${rocksdbCompression}

# Whether or not to enable rocksdb's statistics, disabled by default
--enable_rocksdb_statistics=false

# Statslevel used by rocksdb to collection statistics, optional values are
#   * kExceptHistogramOrTimers, disable timer stats, and skip histogram stats
#   * kExceptTimers, Skip timer stats
#   * kExceptDetailedTimers, Collect all stats except time inside mutex lock AND time spent on compression.
#   * kExceptTimeForMutex, Collect all stats except the counters requiring to get time inside the mutex lock.
#   * kAll, Collect all stats
--rocksdb_stats_level=kExceptHistogramOrTimers

# Whether or not to enable rocksdb's prefix bloom filter, enabled by default.
--enable_rocksdb_prefix_filtering=true
# Whether or not to enable rocksdb's whole key bloom filter, disabled by default.
--enable_rocksdb_whole_key_filtering=false

############## rocksdb Options ##############
# rocksdb DBOptions in json, each name and value of option is a string, given as "option_name":"option_value" separated by comma
--rocksdb_db_options=${rocksdbDbOptions}
# rocksdb ColumnFamilyOptions in json, each name and value of option is string, given as "option_name":"option_value" separated by comma
--rocksdb_column_family_options=${rocksdbColumnFamilyOptions}
# rocksdb BlockBasedTableOptions in json, each name and value of option is string, given as "option_name":"option_value" separated by comma
--rocksdb_block_based_table_options=${rocksdbBlockBasedTableOptions}

############### misc ####################
# Whether turn on query in multiple thread
--query_concurrently=true
# Whether remove outdated space data
--auto_remove_invalid_space=true
# Network IO threads number
--num_io_threads=${numIoThreads}
# Max active connections for all networking threads. 0 means no limit.
# Max connections for each networking thread = num_max_connections / num_netio_threads
--num_max_connections=${storageNumMaxConnections}
# Worker threads number to handle request
--num_worker_threads=${storageNumWorkerThreads}
# Maximum subtasks to run admin jobs concurrently
--max_concurrent_subtasks=${maxConcurrentSubtasks}
# The rate limit in bytes when leader synchronizes snapshot data
--snapshot_part_rate_limit=10485760
# The amount of data sent in each batch when leader synchronizes snapshot data
--snapshot_batch_size=1048576
# The rate limit in bytes when leader synchronizes rebuilding index
--rebuild_index_part_rate_limit=4194304
# The amount of data sent in each batch when leader synchronizes rebuilding index
--rebuild_index_batch_size=1048576

########## memory tracker ##########
# trackable memory ratio (trackable_memory / (total_memory - untracked_reserved_memory) )
--memory_tracker_limit_ratio=${storageMemoryTrackerLimitRatio}
# untracked reserved memory in Mib
--memory_tracker_untracked_reserved_memory_mb=${storageMemoryTrackerUntrackedReservedMemoryMb}

# enable log memory tracker stats periodically
--memory_tracker_detail_log=false
# log memory tacker stats interval in milliseconds
--memory_tracker_detail_log_interval_ms=60000

# enable memory background purge (if jemalloc is used)
--memory_purge_enabled=${storageMemoryPurgeEnabled}
# memory background purge interval in seconds
--memory_purge_interval_seconds=${storageMemoryPurgeIntervalSeconds}
```


### 3、新增worker源码Handler

**修改 com.datasophon.worker.handler.ConfigureServiceHandler**

**新增：**

```shell
if (("Meta".equals(serviceRoleName)
                         || "Graph".equals(serviceRoleName)
                         || "Storage".equals(serviceRoleName))
                         && "localIp".equals(config.getName())
                     ){
                         config.setValue(InetAddress.getLocalHost().getHostAddress());
                    }
```

![](img/datasophon集成nebulagraph/1.png)


### 4、重启

**各节点worker重启**

```shell
sh /opt/datasophon/datasophon-worker/bin/datasophon-worker.sh restart worker debug
```

**主节点重启api**

```shell
sh /opt/apps/datasophon-manager-1.2.1/bin/datasophon-api.sh restart api debug
```

### 5、配置样例

![](img/datasophon集成nebulagraph/2.png)

### 6、代码测试

##### 创建maven项目

**依赖信息：**
```shell
<dependency>
    <groupId>org.nebula-contrib</groupId>
    <artifactId>nebula-jdbc</artifactId>
    <version>3.8.0</version>
</dependency>
```
**测试代码：**
```shell

// Get and register the default NebulaDriver, the default connection address is 127.0.0.1:9669, the rest of the default parameters can be found in NebulaDriver::setDefaultPoolProperties()
NebulaDriver defaultDriver = new NebulaDriver();

// If you just need to specify an address to connect and let the rest parameters to be set as default, NebulaDriver (String address) can be used
NebulaDriver customizedUrlDriver = new NebulaDriver("192.168.1.54:9669");

// If you want to connect to a specific service address and customize the connection configuration, you can use a custom NebulaDriver by encapsulating the configuration parameters in a Properties object and call NebulaDriver::NebulaDriver(Properties poolProperties)
Properties poolProperties = new Properties();
ArrayList<HostAddress> addressList = new ArrayList<>();
addressList.add(new HostAddress("192.168.1.54", 9669));

poolProperties.put("addressList", addressList);
poolProperties.put("minConnsSize", 2);
poolProperties.put("maxConnsSize", 12);
poolProperties.put("timeout", 1015);
poolProperties.put("idleTime", 727);
poolProperties.put("intervalIdle", 1256);
poolProperties.put("waitTime", 1256);

NebulaDriver customizedDriver = new NebulaDriver(poolProperties);

// get Connection
Connection connection = DriverManager.getConnection("jdbc:nebula://192.168.1.54:9669", "root", "root");

// get Statement and execute
Statement statement = connection.createStatement();

String queryStatementNgql = "match (v:testNode) return v.theString as theString, v.theInt as theInt";
ResultSet queryStatementResult = statement.executeQuery(queryStatementNgql);

// get data from resultset
while (queryStatementResult.next()){
String theString = queryStatementResult.getString("theString");
int theInt = queryStatementResult.getInt(2);
}

String insertTestNode = "INSERT VERTEX testNode (theString, theInt, theDouble, theTrueBool, theFalseBool, theDate, theTime, theDatetime) VALUES " +
    "\"testNode_7\":(\"Young\", 20, , 12.56, true, false, date(\"1949-10-01\"), time(\"15:00:00.000\"), datetime(\"1949-10-01T15:00:00.000\")); ";
statement.executeUpdate(insertTestNode);

// get PreparedStatement, set configuration parameters and execute
String insertPreparedStatementNgql = "INSERT VERTEX testNode (theString, theInt, theDouble, theTrueBool, theFalseBool, theDate, theTime, theDatetime) VALUES " +
    "\"testNode_8\":(?, ?, ?, ?, ?, ?, ?, ?); ";
PreparedStatement insertPreparedStatement = connection.prepareStatement(insertPreparedStatementNgql);

insertPreparedStatement.setString(1, "YYDS");
insertPreparedStatement.setInt(2, 98);
insertPreparedStatement.setDouble(3, 12.56);
insertPreparedStatement.setBoolean(4, true);
insertPreparedStatement.setBoolean(5, false);
insertPreparedStatement.setDate(6, Date.valueOf("1949-10-01"));
insertPreparedStatement.setTime(7, Time.valueOf("15:00:00"));
// make a class cast and then call setDatetime
NebulaPreparedStatement nebulaPreparedStatement = (NebulaPreparedStatement) insertPreparedStatement;
nebulaPreparedStatement.setDatetime(8, new java.util.Date());

insertPreparedStatement.execute();

//  close connection
connection.close();

```
