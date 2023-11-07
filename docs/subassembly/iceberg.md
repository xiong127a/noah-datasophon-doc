---
id: iceberg
sidebar_position: 2
title: iceberg
tags:
  - iceberg
---
## 一、概述
为了解决数据存储和计算引擎之间的适配的问题，Netflix开发了Iceberg，2018年11月16日进入Apache孵化器，2020 年5月19日从孵化器毕业，成为Apache的顶级项目。
Iceberg是一个面向海量数据分析场景的开放表格式（Table Format）。表格式（Table Format）可以理解为元数据以及数据文件的一种组织方式，处于计算框架（Flink，Spark...）之下，数据文件之上。
## 二、特性
### 2.1 数据存储、计算引擎插件化
Iceberg提供一个开放通用的表格式（Table Format）实现方案，不和特定的数据存储、计算引擎绑定。目前大数据领域的常见数据存储（HDFS、S3...），计算引擎（Flink、Spark...）都可以接入Iceberg。
在生产环境中，可选择不同的组件搭使用。甚至可以不通过计算引擎，直接读取存在文件系统上的数据。
### 2.2 实时流批一体
Iceberg上游组件将数据写入完成后，下游组件及时可读，可查询。可以满足实时场景.并且Iceberg同时提供了流/批读接口、流/批写接口。可以在同一个流程里, 同时处理流数据和批数据，大大简化了ETL链路。
### 2.3 数据表演化（Table Evolution）
Iceberg可以通过SQL的方式进行表级别模式演进。进行这些操作的时候，代价极低。 不存在读出数据重新写入或者迁移数据这种费时费力的操作。
比如在常用的Hive中，如果我们需要把一个按天分区的表，改成按小时分区。此时，不能再原表之上直接修改，只能新建一个按小时分区的表，然后再把数据Insert到新的小时分区表。而且，即使我们通过Rename的命令把新表的名字改为原表，使用原表的上次层应用, 也可能由于分区字段修改，导致需要修改 SQL，这样花费的经历是非常繁琐的。
### 2.4 模式演化（Schema Evolution）
Iceberg支持下面几种模式演化：

- ADD：向表或者嵌套结构增加新列
- Drop：从表中或者嵌套结构中移除一列
- Rename：重命名表中或者嵌套结构中的一列
- Update：将复杂结构(struct, map<key, value>, list)中的基本类型扩展类型长度, 比如tinyint修改成int.
- Reorder：改变列或者嵌套结构中字段的排列顺序

Iceberg保证模式演化（Schema Evolution）是没有副作用的独立操作流程, 一个元数据操作, 不会涉及到重写数据文件的过程。具体的如下:

- 增加列时候，不会从另外一个列中读取已存在的的数据
- 删除列或者嵌套结构中字段的时候，不会改变任何其他列的值
- 更新列或者嵌套结构中字段的时候，不会改变任何其他列的值
- 改变列列或者嵌套结构中字段顺序的时候，不会改变相关联的值

在表中Iceberg 使用唯一ID来定位每一列的信息。新增一个列的时候,会新分配给它一个唯一ID, 并且绝对不会使用已经被使用的ID。
使用名称或者位置信息来定位列的, 都会存在一些问题, 比如使用名称的话,名称可能会重复, 使用位置的话, 不能修改顺序并且废弃的字段也不能删除。
### 2.5 分区演化（Partition Evolution）
Iceberg可以在一个已存在的表上直接修改，因为Iceberg的查询流程并不和分区信息直接关联。
当我们改变一个表的分区策略时，对应修改分区之前的数据不会改变, 依然会采用老的分区策略，新的数据会采用新的分区策略，也就是说同一个表会有两种分区策略，旧数据采用旧分区策略，新数据采用新新分区策略, 在元数据里两个分区策略相互独立，不重合。
在查询数据的时候，如果存在跨分区策略的情况，则会解析成两个不同执行计划，如Iceberg官网提供图所示：
![image.png](img/iceberg/1.png)
图中booking_table表2008年按月分区，进入2009年后改为按天分区，这两中分区策略共存于该表中。
借助Iceberg的隐藏分区（Hidden Partition），在写SQL 查询的时候，不需要在SQL中特别指定分区过滤条件，Iceberg会自动分区，过滤掉不需要的数据。
Iceberg分区演化操作同样是一个元数据操作, 不会重写数据文件。
### 2.6 列顺序演化（Sort Order Evolution）
Iceberg可以在一个已经存在的表上修改排序策略。修改了排序策略之后, 旧数据依旧采用老排序策略不变。往Iceberg里写数据的计算引擎总是会选择最新的排序策略, 但是当排序的代价极其高昂的时候, 就不进行排序了。
### 2.7 隐藏分区（Hidden Partition）
Iceberg的分区信息并不需要人工维护, 它可以被隐藏起来. 不同其他类似Hive 的分区策略, Iceberg的分区字段/策略（通过某一个字段计算出来），可以不是表的字段和表数据存储目录也没有关系。在建表或者修改分区策略之后，新的数据会自动计算所属于的分区。在查询的时候同样不用关系表的分区是什么字段/策略，只需要关注业务逻辑，Iceberg会自动过滤不需要的分区数据。
正是由于Iceberg的分区信息和表数据存储目录是独立的，使得Iceberg的表分区可以被修改,而且不和涉及到数据迁移。
### 2.8 镜像数据查询（Time Travel）
Iceberg提供了查询表历史某一时间点数据镜像（snapshot）的能力。通过该特性可以将最新的SQL逻辑，应用到历史数据上。
### 2.9 支持事务（ACID）
Iceberg通过提供事务（ACID）的机制，使其具备了upsert的能力并且使得边写边读成为可能，从而数据可以更快的被下游组件消费。通过事务保证了下游组件只能消费已commit的数据，而不会读到部分甚至未提交的数据。
### 3.0 基于乐观锁的并发支持
Iceberg基于乐观锁提供了多个程序并发写入的能力并且保证数据线性一致。
### 3.1 文件级数据剪裁
Iceberg的元数据里面提供了每个数据文件的一些统计信息，比如最大值，最小值，Count计数等等。因此，查询SQL的过滤条件除了常规的分区，列过滤，甚至可以下推到文件级别，大大加快了查询效率。
### 3.2 其他数据湖框架的对比
![image.png](img/iceberg/2.png)
![image.png](img/iceberg/3.png)
## 三、存储结构
### 3.1 存储样例
首先使用 spark 创建一张表 ，再使用 spark 执行两次插入操作。
```shell
CREATE TABLE local.iceberg_db.events (
	event_time timestamp,
	device_id bigint)
USING ICEBERG
PARTITIONED BY (
  days(event_time),
  bucket(64,device_id))

INSERT INTO local.iceberg_db.events VALUES (current_timestamp(), 1), (current_timestamp(), 2), (current_timestamp(), 3)
INSERT INTO local.iceberg_db.events VALUES (current_timestamp(), 1), (current_timestamp(), 2), (current_timestamp(), 3)
```
在 Insert 执行完成后，最终生成的文件结构，如下图所示，主要可以分为三类文件:

1. 数据文件，普通的 Parquet 文件，存放着写入的数据。
2. 元数据文件，主要是 avro 和 json 类型，这正是 Iceberg 表和 Hive 表的本质区别。
3. catalog（version-hint.txt 文件，只有使用 Hadoop catalog 才会存在此文件）

![](img/iceberg/4.png)
### 3.2 文件详解
![image.png](img/iceberg/5.png)
![image.png](img/iceberg/6.png)
#### 3.2.1、数据文件 data files
数据文件是Apache Iceberg表真实存储数据的文件，一般是在表的数据存储目录的data目录下，如果我们的文件格式选择的是parquet,那么文件是以“.parquet”结尾。
例如：00000-0-atguigu_20230203160458_22ee74c9-643f-4b27-8fc1-9cbd5f64dad4-job_1675409881387_0007-00001.parquet 就是一个数据文件。
Iceberg每次更新会产生多个数据文件（data files）。
#### 3.2.2、表快照Snapshot
快照代表一张表在某个时刻的状态。每个快照里面会列出表在某个时刻的所有 data files 列表。data files是存储在不同的manifest files里面，manifest files是存储在一个Manifest list文件里面，而一个Manifest list文件代表一个快照。
#### 3.2.3、清单列表 manifestlist file
manifest list是一个元数据文件，它列出构建表快照（Snapshot）的清单（Manifest file）。这个元数据文件中存储的是Manifest file列表，每个Manifest file占据一行。每行中存储了Manifest file的路径、其存储的数据文件（data files）的分区范围，增加了几个数文件、删除了几个数据文件等信息，这些信息可以用来在查询时提供过滤，加快速度。
例如：snap-6746266566064388720-1-52f2f477-2585-4e69-be42-bbad9a46ed17.avro就是一个Manifest List文件。
![](img/iceberg/7.png)
#### 3.2.4、清单文件Manifest file
Manifest file也是一个元数据文件，它列出组成快照（snapshot）的数据文件（data files）的列表信息。每行都是每个数据文件的详细描述，包括数据文件的状态、文件路径、分区信息、列级别的统计信息（比如每列的最大最小值、空值数等）、文件的大小以及文件里面数据行数等信息。其中列级别的统计信息可以在扫描表数据时过滤掉不必要的文件。
Manifest file是以avro格式进行存储的，以“.avro”后缀结尾，例如：52f2f477-2585-4e69-be42-bbad9a46ed17-m0.avro。
![](img/iceberg/8.png)
#### 3.2.5、**metadata file**
Iceberg 文件组织结构图中 的 json 文件，每次提交表的时候生成一个，上面一共有 3 个 metadata.json 文件，创建表的时候生成一个，每 insert 一次生成一个。包含的信息主要有：

1. 当前表的 schema 信息和历史的 schema 信息。
2. 表的提交历史（快照）和当前快照ID。快照中包含当前表的一些统计信息，例如文件总大小，文件个数，总行数。
3. 文件路径、分区等其它信息。
4. ![](img/iceberg/9.png)
## 四、集成
各组件支持版本信息 ：[https://iceberg.apache.org/multi-engine-support/](https://iceberg.apache.org/multi-engine-support/)
### 1、Hive
#### 1.1 集成hive
上传 iceberg-hive-runtime-1.4.0.jar 包到所有 Hive节点 /opt/datasophon/hive/auxlibs 中
```shell
chown hive:hadoop iceberg-hive-runtime-1.4.0.jar
chmod 775 iceberg-hive-runtime-1.4.0.jar
```
hive配置文件 **hive-site.xml** 增加配置后重启hive
```shell
<property>
    <name>iceberg.engine.hive.enabled</name>
    <value>true</value>
</property>

<property>
    <name>hive.aux.jars.path</name>
    <value>/opt/module/hive/auxlib</value>
</property>
```
#### 1.2 创建和管理 Catalog
Iceberg支持多种不同的Catalog类型，例如:Hive、Hadoop、亚马逊的AWS Glue和自定义Catalog。
根据不同配置，分为三种情况：

1. 没有设置iceberg.catalog，默认使用HiveCatalog
2. 设置了iceberg.catalog的类型，使用指定的Catalog类型，如下表格：
| **配置项** | **说明** |
| --- | --- |
| **iceberg.catalog.<catalog_name>.type** | Catalog的类型: hive, hadoop, 如果使用自定义Catalog，则不设置 |
| **iceberg.catalog.<catalog_name>.catalog-impl** | Catalog的实现类, 如果上面的type没有设置，则此参数必须设置 |
| **iceberg.catalog.<catalog_name>.<key>** | Catalog的其他配置项 |

3. 设置iceberg.catalog=location_based_table，直接通过指定的根路径来加载Iceberg表
#### 1.3 使用 HiveCatalog
```shell
# 防止namenode内存空间不够
set hive.exec.mode.local.auto=true;
set iceberg.catalog.iceberg_hive.type=hive;
set iceberg.catalog.iceberg_hive.uri=thrift://hadoop1:9083;
set iceberg.catalog.iceberg_hive.clients=10;
set iceberg.catalog.iceberg_hive.warehouse=hdfs://hadoop1:8020/user/hive/warehouse/iceberg-hive;

CREATE TABLE iceberg_test2 (i int) 
STORED BY 'org.apache.iceberg.mr.hive.HiveIcebergStorageHandler'
TBLPROPERTIES('iceberg.catalog'='iceberg_hive');
 
INSERT INTO iceberg_test2 values(1);
```
#### 1.4 **使用HadoopCatalog**
```shell
set hive.exec.mode.local.auto=true;
set iceberg.catalog.iceberg_hadoop.type=hadoop;
set iceberg.catalog.iceberg_hadoop.warehouse=hdfs://hadoop1:8020/user/hive/warehouse/iceberg-hadoop;

CREATE TABLE iceberg_test3 (i int) 
STORED BY 'org.apache.iceberg.mr.hive.HiveIcebergStorageHandler' 
LOCATION 'hdfs://hadoop1:8020/user/hive/warehouse/iceberg-hadoop/default/iceberg_test3'
TBLPROPERTIES('iceberg.catalog'='iceberg_hadoop');

INSERT INTO iceberg_test3 values(1);
```
#### 1.5 如果报错org.apache.hadoop.util.DiskChecker$DiskErrorException: Directory is not writable: /data/mapred
修改/data/mapred目录权限
#### 1.6 如果报错FAILED: Execution Error, return code 2 from org.apache.hadoop.hive.ql.exec.mr.MapRedTask
```shell
set hive.exec.mode.local.auto=true;
```
### 2、spark
#### 2.1 集成
上传 iceberg-spark-runtime-3.2_2.12-1.4.0.jar 包到所有 Spark 节点 /opt/datasophon/spark3/jars 中
```shell
chown hadoop:hadoop iceberg-spark-runtime-3.2_2.12-1.4.0.jar
chmod 775 iceberg-spark-runtime-3.2_2.12-1.4.0.jar
```
#### 2.2 使用
Spark中支持两种Catalog的设置：hive和hadoop
编辑spark conf目录下的 spark-defaults.conf 文件，添加如下配置
hive catalog:
```shell
spark.sql.catalog.hive_prod = org.apache.iceberg.spark.SparkCatalog
spark.sql.catalog.hive_prod.type = hive
spark.sql.catalog.hive_prod.uri = thrift://hadoop1:9083
```
hadoop catalog:
```shell
spark.sql.catalog.hadoop_prod = org.apache.iceberg.spark.SparkCatalog
spark.sql.catalog.hadoop_prod.type = hadoop
spark.sql.catalog.hadoop_prod.warehouse = hdfs://hadoop1:8020/user/hive/warehouse/spark-iceberg
```

使用：
```shell
# 根据配置选择
use hive_prod;
use hadoop_prod;

CREATE TABLE hive_prod.default.a (
    id bigint,
    count bigint)
USING iceberg;
CREATE TABLE hive_prod.default.b (
    id bigint,
count bigint,
flag string)
USING iceberg;
INSERT INTO hive_prod.default.a VALUES (1, 1), (2, 2), (3, 3);
INSERT INTO hive_prod.default.a VALUES (4, 4), (2, 3), (5, 5);
INSERT INTO hive_prod.default.b VALUES (1, 1, 'a'), (2, 2, 'b'), (4, 4, 'd');
select * from hive_prod.default.a;
```

### 3、flink
#### 3.1 集成
上传
iceberg-flink-runtime-1.16-1.4.0.jar
flink-sql-connector-hive-3.1.2_2.12-1.16.2.jar
到 flink lib
#### 3.2 使用
```shell
./bin/yarn-session.sh -d
./bin/sql-client.sh embedded -s yarn-session

-- 设置页面查询显示方式
set sql-client.execution.result-mode=tableau;
```
语法：
```shell
CREATE CATALOG <catalog_name> WITH (
  'type'='iceberg',
  `<config_key>`=`<config_value>`
); 
```

- type: 必须是iceberg。（必须）
- catalog-type: 内置了hive和hadoop两种catalog，也可以使用catalog-impl来自定义catalog。（可选）
- catalog-impl: 自定义catalog实现的全限定类名。如果未设置catalog-type，则必须设置。（可选）
- property-version: 描述属性版本的版本号。此属性可用于向后兼容，以防属性格式更改。当前属性版本为1。（可选）
- cache-enabled: 是否启用目录缓存，默认值为true。（可选）
- cache.expiration-interval-ms: 本地缓存catalog条目的时间(以毫秒为单位)；负值，如-1表示没有时间限制，不允许设为0。默认值为-1。（可选）



**使用hive catalog:**
```shell
CREATE CATALOG hive_catalog WITH (
  'type'='iceberg',
  'catalog-type'='hive',
  'uri'='thrift://hadoop1:9083',
  'clients'='5',
  'property-version'='1',
  'warehouse'='hdfs://hadoop1:8020/user/hive/warehouse/iceberg-hive'
);

use catalog hive_catalog;
```

- uri: Hive metastore的thrift uri。(必选)
- clients:Hive metastore客户端池大小，默认为2。(可选)
- warehouse: 数仓目录。
- hive-conf-dir:包含hive-site.xml配置文件的目录路径，hive-site.xml中hive.metastore.warehouse.dir 的值会被warehouse覆盖。
- hadoop-conf-dir:包含core-site.xml和hdfs-site.xml配置文件的目录路径。
```shell
CREATE DATABASE iceberg_db;
USE iceberg_db;
CREATE TABLE `hive_catalog`.`default`.`sample` (
    id BIGINT COMMENT 'unique id',
    data STRING
);
INSERT INTO `hive_catalog`.`default`.`sample` VALUES (1, 'a');
select * from `hive_catalog`.`default`.`sample`;
```


**使用hadoop catalog:**
```shell
CREATE CATALOG hadoop_catalog WITH (
  'type'='iceberg',
  'catalog-type'='hadoop',
  'warehouse'='hdfs://hadoop1:8020/user/hive/warehouse/iceberg-hadoop',
  'property-version'='1'
);

use catalog hadoop_catalog;
```
warehouse:存放元数据文件和数据文件的HDFS目录。（必需）
