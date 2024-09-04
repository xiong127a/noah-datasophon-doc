# hive-testbench

**hortonworks 出的测试hive工具，集成了 TPC-DS 和 TPC-H。**

## 下载源码

[https://github.com/hortonworks/hive-testbench](https://github.com/hortonworks/hive-testbench)

## 提前准备

**maven及java环境**

```shell
sudo yum -y install patch gcc gcc-c++
```

## 解压编译

```shell
./tpch-build.sh
```

## 生成数据

### 修改配置

**这里测试版本为3.1.0，需要提前修改配置sql文件 settings/load-flat.sql**

```shell
# 注释这行，当前版本不支持这个参数
-- set hive.optimize.sort.dynamic.partition.threshold=0;
```

### 生成数据

**先输入这个指令可以看到任务运行时实际跑的命令**

```shell
export DEBUG_SCRIPT=ON
```

**生成 2GB 数据到hive，指定数据在hdfs路径为/tpch-test-2**

```shell
./tpch-setup.sh 2 /tpch-test-2
```

### 后台生成原理

**运行脚本后在后台执行流程：**

**检查hdfs指定目录是否有数据，没有则生成**

**hdfs dfs -mkdir -p /tpch-test-2**

**hdfs dfs -ls /tpch-test-2/2/lineitem**

**cd tpch-gen**

**hadoop jar target/tpch-gen-1.0-SNAPSHOT.jar -d /tpch-test-2/2/ -s 2**

**hdfs dfs -ls /tpch-test-2/2/lineitem**

**创建hive外部表，这个其实是将参数替换到alltables.sql脚本然后运行**

**hive -i settings/load-flat.sql -f ddl-tpch/bin_flat/alltables.sql -d DB=tpch_text_2 -d LOCATION=/tpch-test-2/2**

**-i  settings/load-flat.sql ：设置一些初始参数或配置环境  **

** -f ddl-tpch/bin_flat/alltables.sql  ： 创建表、加载数据等DDL操作  **

** -d DB=tpch_text_2  ： 指定数据库名称  **

** -d LOCATION=/tpch-test-2/2  ： 指定数据的存储位置 **

**load-flat.sql:**

```shell
# 允许在 Hive 中进行动态分区插入操作时不强制要求所有的分区列都要在插入语句中明确指定。
set hive.exec.dynamic.partition.mode=nonstrict;
# 设置每个节点可以创建的最大动态分区数量。
set hive.exec.max.dynamic.partitions.pernode=1000000;
# 设置整个插入操作中可以创建的最大动态分区数量。
set hive.exec.max.dynamic.partitions=1000000;
# 设置 Hive 操作中可以创建的最大文件数量。
set hive.exec.max.created.files=1000000;
# 启用自动统计信息收集。
set hive.stats.autogather=true;
# 优化动态分区的排序阈值。
set hive.optimize.sort.dynamic.partition.threshold=0;
```

**alltables.sql:**

```shell
create database if not exists tpch_text_2;
use tpch_text_2;
drop table if exists lineitem;
create external table lineitem
(L_ORDERKEY BIGINT,
 L_PARTKEY BIGINT,
 L_SUPPKEY BIGINT,
 L_LINENUMBER INT,
 L_QUANTITY DOUBLE,
 L_EXTENDEDPRICE DOUBLE,
 L_DISCOUNT DOUBLE,
 L_TAX DOUBLE,
 L_RETURNFLAG STRING,
 L_LINESTATUS STRING,
 L_SHIPDATE STRING,
 L_COMMITDATE STRING,
 L_RECEIPTDATE STRING,
 L_SHIPINSTRUCT STRING,
 L_SHIPMODE STRING,
 L_COMMENT STRING)
ROW FORMAT DELIMITED FIELDS TERMINATED BY '|' STORED AS TEXTFILE
LOCATION '/tpch-test-2/2/lineitem';
# 其他表创建语句............
```

**将外部表数据加载到内部表**

**hive -i settings/load-flat.sql -f ddl-tpch/bin_flat/part.sql -d DB=tpch_flat_orc_2 -d SOURCE=tpch_text_2 -d BUCKETS=13 -d SCALE=2 -d REDUCERS=2 -d FILE=orc**

**-i  settings/load-flat.sql ：设置一些初始参数或配置环境   **

**-f ddl-tpch/bin_flat/part.sql  ： 分区表创建和数据加载等操作  **

** -d DB=tpch_flat_orc_2  ： 指定数据库名称  **

** -d SOURCE=tpch_text_2  ： 指定数据源数据库名称  **

** -d BUCKETS=13  ： 指定表的桶（bucket）数量。  **

** -d SCALE=2  ： 指定数据集的规模  **

** -d REDUCERS=2  ： reduce任务数量  **

** -d FILE=orc  ： 指定文件格式  **

**循环脚本加载不同表数据：**

```shell
create database if not exists tpch_flat_orc_2 ;
use tpch_flat_orc_2 ;
drop table if exists part;
create table part
stored as orc 
as select * from tpch_text_2.part
cluster by p_brand;
```

**为了后续查询更快，又收集了表中列统计信息**

**hive -i settings/load-flat.sql -f ddl-tpch/bin_flat/analyze.sql --database tpch_flat_orc_2**

**可以查看分析完后的某个表统计结果：**

```shell
DESCRIBE FORMATTED tpch_flat_orc_2.customer;
```

## 查询数据

### 查询

**修改文件 sample-queries-tpch/testbench.settings ，注释掉下面配置项**

```shell
-- set hive.security.authorization.enabled=false;
-- set hive.security.metastore.authorization.manager=org.apache.hadoop.hive.ql.security.authorization.StorageBasedAuthorizationProvider;
-- set hive.server2.enable.doAs=false;
```

**运行查询**

```shell
cd sample-queries-tpch
 # 自定义参数配置后进入客户端
 hive -i testbench.settings
 hive> use tpch_flat_orc_2;
 hive> source /opt/apps/hive-testbench/hive-testbench-hdp3/sample-queries-tpch/tpch_query1.sql;
```

**一键运行所有sql查询脚本：**

**将下面脚本放在sample-queries-tpch目录下**

```shell
#!/bin/bash

# 检查是否传入了数据库名参数
if [ $# -lt 1 ]; then
    echo "Error: Please provide the database name as the first argument."
    exit 1
fi

DATABASE="$1"
SQL_DIR="./"
SETTINGS_FILE="./testbench.settings"

# 获取当前时间作为开始时间
start_time=$(date +%s)

# 加载testbench.settings中的配置项并选择数据库
echo "Loading settings from $SETTINGS_FILE and using database $DATABASE..."
hive -i "$SETTINGS_FILE" -e "USE $DATABASE; SELECT 1;"

# 依次运行每个SQL文件并统计时间
total_query_time=0
for sql_file in tpch_query{1..22}.sql; do
    full_path="$SQL_DIR/$sql_file"
    if [ -f "$full_path" ]; then
		echo "--------------------------------------------------------------------------------------------------------------------"
        echo "Running $full_path..."
        echo "$sql_file"
        echo "--------------------------------------------------------------------------------------------------------------------"
        # 获取单个文件开始时间
        file_start_time=$(date +%s)
        start_time_human=$(date +"%Y-%m-%d %H:%M:%S" -d @$file_start_time)
        
        # 运行Hive查询
        hive -i "$SETTINGS_FILE" -e "USE $DATABASE; SOURCE $full_path;"
        
        # 获取单个文件结束时间
        file_end_time=$(date +%s)
        end_time_human=$(date +"%Y-%m-%d %H:%M:%S" -d @$file_end_time)
        
        # 计算单个文件运行时间
        file_runtime=$((file_end_time - file_start_time))
        total_query_time=$((total_query_time + file_runtime))
        
        echo "Query $sql_file started at $start_time_human and ended at $end_time_human, taking $file_runtime seconds."
    else
        echo "File $full_path does not exist."
    fi
done

# 获取当前时间作为结束时间
end_time=$(date +%s)

# 计算总运行时间
total_runtime=$((end_time - start_time))

# 统计数据库总条目数和数据容量
total_rows=$(hive -i "$SETTINGS_FILE" -e "USE $DATABASE; SHOW TABLES;" | tail -n +3 | xargs -I {} hive -i "$SETTINGS_FILE" -e "USE $DATABASE; SELECT COUNT(*) FROM {};" | awk '{s+=$1} END {print s}')

# 计算查询能力
query_ability=$(echo "scale=2; $total_rows / $total_query_time" | bc)

echo "Total time taken: $total_runtime seconds."
echo "Total rows in database: $total_rows."
echo "Query ability (rows per second): $query_ability."
```

**运行**

```shell
sh run-all.sh 库名
sh run-all.sh tpch_flat_orc_2
```

### 设置的配置项：

#### 基础设置

* **指定Hive的数据库模式名称** 配置项：**set ambari.hive.db.schema.name=hive;**
* **禁用文件系统缓存（提高一致性）** 配置项：**set fs.file.impl.disable.cache=true;**
* **禁用HDFS文件系统缓存（提高一致性）** 配置项：**set fs.hdfs.impl.disable.cache=true;**

#### 自动转换和优化

* **启用无条件自动转换连接任务** 配置项：**set hive.auto.convert.join.noconditionaltask=true;**
* **启用自动连接转换** 配置项：**set hive.auto.convert.join=true;**
* **启用自动转换Sort-Merge Join** 配置项：**set hive.auto.convert.sortmerge.join=true;**

#### Compactor相关配置

* **设置Compactor中止事务的阈值** 配置项：**set hive.compactor.abortedtxn.threshold=1000;**
* **设置Compactor检查间隔时间（秒）** 配置项：**set hive.compactor.check.interval=300;**
* **设置Compactor delta文件数量阈值** 配置项：**set hive.compactor.delta.num.threshold=10;**
* **设置Compactor delta文件百分比阈值** 配置项：**set hive.compactor.delta.pct.threshold=0.1f;**
* **禁用Compactor Initiator** 配置项：**set hive.compactor.initiator.on=false;**
* **设置Compactor工作线程数** 配置项：**set hive.compactor.worker.threads=0;**
* **设置Compactor工作超时时间（秒）** 配置项：**set hive.compactor.worker.timeout=86400;**

#### 优化和统计

* **启用基于统计信息的查询计算** 配置项：**set hive.compute.query.using.stats=true;**
* **强制启用Bucketing** 配置项：**set hive.enforce.bucketing=true;**
* **强制启用排序** 配置项：**set hive.enforce.sorting=true;**
* **强制启用排序合并桶连接** 配置项：**set hive.enforce.sortmergebucketmapjoin=true;**
* **设置执行引擎为MapReduce** 配置项：**set hive.execution.engine=mr;**
* **设置Limit推送内存使用量阈值** 配置项：**set hive.limit.pushdown.memory.usage=0.04;**
* **启用Map端聚合** 配置项：**set hive.map.aggr=true;**
* **设置MapJoin桶缓存大小** 配置项：**set hive.mapjoin.bucket.cache.size=10000;**
* **禁用Reduce任务的推测执行** 配置项：**set hive.mapred.reduce.tasks.speculative.execution=false;**
* **设置Metastore缓存的对象类型** 配置项：**set hive.metastore.cache.pinobjtypes=Table,Database,Type,FieldSchema,Order;**
* **设置Metastore客户端套接字超时时间（秒）** 配置项：**set hive.metastore.client.socket.timeout=60;**
* **启用Metastore执行setugi** 配置项：**set hive.metastore.execute.setugi=true;**
* **设置Metastore仓库目录** 配置项：**set hive.metastore.warehouse.dir=/apps/hive/warehouse;**
* **禁用BucketMapJoin的排序合并优化** 配置项：**set hive.optimize.bucketmapjoin.sortedmerge=false;**
* **启用BucketMapJoin优化** 配置项：**set hive.optimize.bucketmapjoin=true;**
* **启用索引过滤优化** 配置项：**set hive.optimize.index.filter=true;**
* **设置去重优化的最小Reducer数** 配置项：**set hive.optimize.reducededuplication.min.reducer=4;**
* **启用去重优化** 配置项：**set hive.optimize.reducededuplication=true;**
* **禁用ORC文件分割包含文件页脚** 配置项：**set hive.orc.splits.include.file.footer=false;**

#### 安全和授权

* **禁用安全授权** 配置项：**set hive.security.authorization.enabled=false;**
* **设置Metastore授权管理器** 配置项：**set hive.security.metastore.authorization.manager=org.apache.hadoop.hive.ql.security.authorization.StorageBasedAuthorizationProvider;**
* **禁用HiveServer2的doAs功能** 配置项：**set hive.server2.enable.doAs=false;**

#### Tez相关配置

* **设置Tez默认队列** 配置项：**set hive.server2.tez.default.queues=default;**
* **禁用Tez默认会话初始化** 配置项：**set hive.server2.tez.initialize.default.sessions=false;**
* **设置Tez每个默认队列的会话数** 配置项：**set hive.server2.tez.sessions.per.default.queue=1;**

#### 统计和执行相关配置

* **启用自动收集统计信息** 配置项：**set hive.stats.autogather=true;**
* **设置Tez输入格式** 配置项：**set hive.tez.input.format=org.apache.hadoop.hive.ql.io.HiveInputFormat;**
* **设置事务管理器** 配置项：**set hive.txn.manager=org.apache.hadoop.hive.ql.lockmgr.DummyTxnManager;**
* **设置最大打开事务批次** 配置项：**set hive.txn.max.open.batch=1000;**
* **设置事务超时时间（秒）** 配置项：**set hive.txn.timeout=300;**

#### 向量化执行相关配置

* **启用向量化执行** 配置项：**set hive.vectorized.execution.enabled=true;**
* **设置向量化分组检查间隔** 配置项：**set hive.vectorized.groupby.checkinterval=1024;**
* **设置向量化分组刷新百分比** 配置项：**set hive.vectorized.groupby.flush.percent=1;**
* **设置向量化分组最大条目数** 配置项：set hive.vectorized.groupby.maxentries=1024;
