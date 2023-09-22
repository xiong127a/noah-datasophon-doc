---
id: PrestoDB
sidebar_position: 2
title: PrestoDB
tags:
  - PrestoDB
---
## 一、概念及应用场景

* **Pr**esto是一个分布式SQL查询引擎，用于查询分布在一个或多个不同数据源中的大数据集。
* **千万不要以为Presto可以解析SQL，那么Presto就是一个标准的数据库。**
* **Presto被设计为数据仓库和数据分析产品：数据分析、大规模数据聚集和生成报表。这些工作经常通常被认为是线上分析处理操作。**

**所以说，当公司业务有跨库分析时（一般情况是，业务数据库分布在各个部门），一些数据需要配合其他部门的数据进行关联查询，这个时候可以考虑Presto。但是目前，对于MySQL统计查询在性能上有瓶颈。可考虑将数据按时间段归档到HDFS中，以提高统计效率。**

**如果需要对业务数据库进行较为实时的统计，而且不需要跨库操作的时候，建议还是直连数据库。**

## 二、架构

**Presto是一个运行在多台服务器上的分布式系统。完整安装包括一个Coordinator和多个Worker。由客户端提交查询，从Presto命令行CLI提交到Coordinator。Coordinator进行解析，分析并执行查询计划，然后分发处理队列到Worker。**

![](img/PrestoDB/1.png)

**Presto有两类服务器：Coordinator和Worker。**

### 1）Coordinator

**Coordinator**服务器是用来解析语句，执行计划分析和管理**Presto**的**W**orker**结点。**Presto**安装必须有一个**Coordinator**和多个**W**orker**。如果用于开发环境和测试，则一个**Presto**实例可以同时担任这两个角色。

**Coordinator**跟踪每个**W**ork**的活动情况并协调查询语句的执行。**Coordinator**为每个查询建立模型，模型包含多个**S**tage**，每个**S**tage**再转为**T**ask**分发到不同的**W**orker**上执行。**

**Coordinator**与**Worker**、**C**lient**通信是通过**REST API**。**

### 2）Worker

**Worker**是负责执行任务和处理数据。**Worker**从**C**onnector**获取数据。**Worker**之间会交换中间数据。**Coordinator**是负责从**Worker**获取结果并返回最终结果给**C**lient**。

**当**Worker**启动时，会广播自己去发现 **Coordinator**，并告知 **Coordinator**它是可用，随时可以接受**T**ask**。

**Worker**与**Coordinator**、**Worker**通信是通过**REST API**。

### 3）数据源

**贯穿全文，你会看到一些术语：**C**onnector**、**C**atelog**、**S**chema**和**T**able**。这些是**Presto**特定的数据源**

#### （1）Connector

**Connector**是适配器，用于**Presto**和数据源（如**Hive**、**RDBMS**）的连接。你可以认为类似**JDBC**那样，但却是**Presto**的**SPI**的实现，使用标准的**API**来与不同的数据源交互。

**Presto**有几个内建**Connector**：**JMX**的**Connector**、**System Connector**（用于访问内建的**System table**）、**Hive**的**Connector**、**TPCH**（用于**TPC-H**基准数据）。还有很多第三方的**Connector**，所以**Presto**可以访问不同数据源的数据。

**每个**C**atalog**都有一个特定的**Connector**。如果你使用**catelog**配置文件，你会发现每个文件都必须包含**connector.name**属性，用于指定**catelog**管理器（创建特定的**Connector**使用）。一个或多个**catelog**用同样的**connector**是访问同样的数据库。例如，你有两个**Hive**集群。你可以在一个**Presto**集群上配置两个**catelog**，两个**catelog**都是用**Hive Connector**，从而达到可以查询两个**Hive**集群。

#### （2）Catelog

**一个**Catelog**包含**Schema**和**Connector**。例如，你配置**JMX**的**catelog**，通过**JXM Connector**访问**JXM**信息。当你执行一条**SQL**语句时，可以同时运行在多个**catelog**。**

**Presto**处理**table**时，是通过表的完全限定（**fully-qualified**）名来找到**catelog**。例如，一个表的权限定名是**hive.test_data.test**，则**test**是表名，**test_data**是**schema**，**hive**是**catelog**。

**Catelog**的定义文件是在**Presto**的配置目录中。

#### （3）Schema

**Schema**是用于组织**table**。把**catelog**好**schema**结合在一起来包含一组的表。当通过**Presto**访问**hive**或**Mysq**时，一个**schema**会同时转为**hive**和**mysql**的同等概念。

#### （4）Table

**Table跟关系型的表定义一样，但数据和表的映射是交给Connector。**

## 三、数据模型

### 1）Presto采取三层表结构：

**Catalog：对应某一类数据源，例如Hive的数据，或MySql的数据**

**S**chema**：对应**M**y**S**ql**中的数据库

**Table：对应MySql中的表**

![](img/PrestoDB/2.png)

### 2）Presto的存储单元包括：

**Pa**ge：多行数据的集合，包含多个列的数据，内部仅提供逻辑行，实际以列式存储。

**Block：一列数据，根据不同类型的数据，通常采取不同的编码方式，了解这些编码方式，有助于自己的存储系统对接presto。**

### 3）不同类型的Block：

1. **Array类型Block，应用于固定宽度的类型，例如int，long，double。block由两部分组成：**
   
   1. **boolean valueIsNull[]**表示每一行是否有值。
   2. **T values[] **每一行的具体值。
2. **可变宽度的Block，应用于String类数据，由三部分信息组成**
   
   1. **Slice**：所有行的数据拼接起来的字符串。
   2. **int offsets[]**：每一行数据的起始便宜位置。每一行的长度等于下一行的起始便宜减去当前行的起始便宜。
   3. **boolean valueIsNull[] **表示某一行是否有值。如果有某一行无值，那么这一行的便宜量等于上一行的偏移量。
3. **固定宽度的String类型的block，所有行的数据拼接成一长串Slice，每一行的长度固定。**
4. **字典block：对于某些列，distinct值较少，适合使用字典保存。主要有两部分组成： **
   
   1. **字典，可以是任意一种类型的**block(**甚至可以嵌套一个字典**block)**，**block**中的每一行按照顺序排序编号。**
   2. **int ids[]表示每一行数据对应的value在字典中的编号。在查找时，首先找到某一行的id，然后到字典中获取真实的值。**

## 四、优缺点

### 1、优点

1. **Presto与Hive对比，都能够处理PB级别的海量数据分析，但Presto是基于内存运算，减少没必要的硬盘IO，所以更快。**
2. **能够连接多个数据源，跨数据源连表查，如从Hive查询大量网站访问记录，然后从Mysql中匹配出设备信息。**
3. **部署也比Hive简单，因为Hive是基于HDFS的，需要先部署HDFS。**

![](img/PrestoDB/3.png)

### 2、缺点

1. **虽然能够处理PB级别的海量数据分析，但不是代表Presto把PB级别都放在内存中计算的。而是根据场景，如count，avg等聚合运算，是边读数据边计算，再清内存，再读数据再计算，这种耗的内存并不高。但是连表查，就可能产生大量的临时数据，因此速度会变慢，反而Hive此时会更擅长。 **
2. **为了达到实时查询，可能会想到用它直连MySql来操作查询，这效率并不会提升，瓶颈依然在MySql，此时还引入网络瓶颈，所以会比原本直接操作数据库要慢。**

## 五、搭建

### 1、解压安装包

```shell
tar -zxvf presto-server-0.283.tar.gz
```

### 2、配置presto

```shell
cd /opt/apps/presto/presto-server-0.283
mkdir etc
mkdir data
```

```shell
vim ./etc/node.properties
```

```shell
node.environment=production
node.id=ffffffff-ffff-ffff-ffff-ffffffffffff1
node.data-dir=/opt/apps/presto/presto-server-0.283/data
```

```shell
node.environment=production
node.id=ffffffff-ffff-ffff-ffff-ffffffffffff2
node.data-dir=/opt/apps/presto/presto-server-0.283/data
```

```shell
node.environment=production
node.id=ffffffff-ffff-ffff-ffff-ffffffffffff3
node.data-dir=/opt/apps/presto/presto-server-0.283/data
```

```shell
vim ./etc/jvm.config
```

```shell
-server
-Xmx16G
-XX:+UseG1GC
-XX:G1HeapRegionSize=32M
-XX:+UseGCOverheadLimit
-XX:+ExplicitGCInvokesConcurrent
-XX:+HeapDumpOnOutOfMemoryError
-XX:+ExitOnOutOfMemoryError
```

```shell
vim ./etc/config.properties
```

```shell
coordinator=true
node-scheduler.include-coordinator=false
http-server.http.port=7777
query.max-memory=5GB
query.max-memory-per-node=1GB
query.max-total-memory-per-node=2GB
discovery-server.enabled=true
discovery.uri=http://192.168.1.54:7777
```

```shell
coordinator=false
http-server.http.port=7777
query.max-memory=5GB
query.max-memory-per-node=1GB
query.max-total-memory-per-node=2GB
discovery.uri=http://192.168.1.54:7777
```

```shell
coordinator=false
http-server.http.port=7777
query.max-memory=5GB
query.max-memory-per-node=1GB
query.max-total-memory-per-node=2GB
discovery.uri=http://192.168.1.54:7777
```

```shell
vim ./etc/log.properties
```

```shell
com.facebook.presto=INFO
```

**在安装目录中创建一个etc目录。在这个etc目录中放入以下配置信息：**

* **节点属性：每个节点的环境配置信息**
* **JVM 配置：JVM的命令行选项**
* **配置属性：Presto server的配置信息**
* **Catalog属性：configuration forConnectors（数据源）的配置信息**

#### 1）Node Properties

**节点属性配置文件：etc/node.properties包含针对于每个节点的特定的配置信息。一个节点就是在一台机器上安装的Presto实例。这份配置文件一般情况下是在Presto第一次安装的时候，由部署系统创建的。一个etc/node.properties配置文件至少包含如下配置信息：**

```shell
node.environment=production
node.id=ffffffff-ffff-ffff-ffff-ffffffffffff
node.data-dir=/var/presto/data
```

**针对上面的配置信息描述如下：**

* **node.environment：集群名称。所有在同一个集群中的Presto节点必须拥有相同的集群名称。**
* **node.id**：每个**Presto**节点的唯一标示。每个节点的**node.id**都必须是唯一的。在**Presto**进行重启或者升级过程中每个节点的**node.id**必须保持不变。如果在一个节点上安装多个**Presto**实例（例如：在同一台机器上安装多个**Presto**节点），那么每个**Presto**节点必须拥有唯一的**node.id**。
* **node.data-dir： 数据存储目录的位置（操作系统上的路径）。Presto将会把日期和数据存储在这个目录下。**

#### 2）JVM配置

**JVM**配置文件，**etc/jvm.config**， 包含一系列在启动**JVM**的时候需要使用的命令行选项。这份配置文件的格式是：一系列的选项，每行配置一个单独的选项。由于这些选项不在**shell**命令中使用。 因此即使将每个选项通过空格或者其他的分隔符分开，**java**程序也不会将这些选项分开，而是作为一个命令行选项处理。（就想下面例子中的**OnOutOfMemoryError**选项）。

**一个典型的etc/jvm.config配置文件如下：**

```shell
-server
-Xmx16G
-XX:+UseG1GC
-XX:G1HeapRegionSize=32M
-XX:+UseGCOverheadLimit
-XX:+ExplicitGCInvokesConcurrent
-XX:+HeapDumpOnOutOfMemoryError
-XX:+ExitOnOutOfMemoryError
```

**由于**OutOfMemoryError**将会导致**JVM**处于不一致状态，所以遇到这种错误的时候我们一般的处理措施就是将**dump headp**中的信息（用于**debugging**），然后强制终止进程。**

**Presto**会将查询编译成字节码文件，因此**Presto**会生成很多**class**，因此我们我们应该增大**Perm**区的大小（在**Perm**中主要存储**class**）并且要允许**Jvm class unloading**。

#### 3）Config Properties

**Presto**的配置文件：**etc/**config.properties**包含了**Presto server**的所有配置信息。每个**Presto server**既是一个**coordinator**也是一个**worker**。但是在大型集群中，处于性能考虑，建议单独用一台机器作为**coordinator**。**

**一个coordinator的etc/config.properties应该至少包含以下信息：**

```shell
coordinator=true
node-scheduler.include-coordinator=false
http-server.http.port=8080
query.max-memory=50GB
query.max-memory-per-node=1GB
discovery-server.enabled=true
discovery.uri=http://example.net:8080
```

**以下是最基本的worker配置：**

```shell
coordinator=true
node-scheduler.include-coordinator=true
http-server.http.port=8080
query.max-memory=5GB
query.max-memory-per-node=1GB
discovery-server.enabled=true
discovery.uri=http://example.net:8080
```

**对配置项解释如下：**

* **coordinator：指定是否运维Presto实例作为一个coordinator(接收来自客户端的查询情切管理每个查询的执行过程)。**
* **node-scheduler.include-coordinator**：是否允许在**coordinator**服务中进行调度工作。对于大型的集群，在一个节点上的**Presto server**即作为**coordinator**又作为**worke**将会降低查询性能。因为如果一个服务器作为**worker**使用，那么大部分的资源都不会被**worker**占用，那么就不会有足够的资源进行关键任务调度、管理和监控查询执行。
* **http-server.http.port**：指定**HTTP server**的端口。**Presto **使用 **HTTP**进行内部和外部的所有通讯。
* **task.max-memory=1GB**：一个单独的任务使用的最大内存 **(**一个查询计划的某个执行部分会在一个特定的节点上执行**)**。 这个配置参数限制的**GROUP BY**语句中的**Group**的数目、**JOIN**关联中的右关联表的大小、**ORDER BY**语句中的行数和一个窗口函数中处理的行数。 该参数应该根据并发查询的数量和查询的复杂度进行调整。如果该参数设置的太低，很多查询将不能执行；但是如果设置的太高将会导致**JVM**把内存耗光。
* **discovery-server.enabled**：**Presto **通过**Discovery **服务来找到集群中所有的节点。为了能够找到集群中所有的节点，每一个**Presto**实例都会在启动的时候将自己注册到**discovery**服务。**Presto**为了简化部署，并且也不想再增加一个新的服务进程，**Presto coordinator **可以运行一个内嵌在**coordinator **里面的**Discovery **服务。这个内嵌的**Discovery **服务和**Presto**共享**HTTP server**并且使用同样的端口。
* **discovery.uri：Discovery server的URI。由于启用了Presto coordinator内嵌的Discovery 服务，因此这个uri就是Presto coordinator的uri。修改example.net:8080，根据你的实际环境设置该URI。注意：这个URI一定不能以“/“结尾。**

#### 4）日志级别

**日志配置文件：etc/log.properties。在这个配置文件中允许你根据不同的日志结构设置不同的日志级别。每个logger都有一个名字（通常是使用logger的类的全标示类名）. Loggers通过名字中的“.“来表示层级和集成关系。 (像java里面的包). 如下面的log配置信息：**

```shell
com.facebook.presto=INFO
```

#### 5）Catalog Properties

**Presto**通过**connectors**访问数据。这些**connectors**挂载在**catalogs**上。**connector **可以提供一个**catalog**中所有的**schema**和表。例如：**Hive connector**将每个**hive**的**database**都映射成为一个**schema**，所以如果**hive connector**挂载到了名为**hive**的**catalog**，并且在**hive**的**web**有一张名为**clicks**的表，那么在**Presto**中可以通过**hive.web.clicks**来访问这张表。

**通过在etc/catalog目录下创建catalog属性文件来完成catalogs的注册。例如：可以先创建一个etc/catalog/jmx.properties文件，文件中的内容如下，完成在jmxcatalog上挂载一个jmxconnector：**

```shell
connector.name=jmx
```

### 3、启停

```shell
# 每台机器执行，会自动发现worker

# 前台启动，如果停止直接ctrl+c
/opt/apps/presto/presto-server-0.283/bin/launcher run
/opt/apps/presto/presto-server-0.283/bin/launcher run
/opt/apps/presto/presto-server-0.283/bin/launcher run

# 后台启动/停止
/opt/apps/presto/presto-server-0.283/bin/launcher start/stop
/opt/apps/presto/presto-server-0.283/bin/launcher start/stop
/opt/apps/presto/presto-server-0.283/bin/launcher start/stop
```

### 4、UI

[http://hadoop1:7777](http://hadoop1:7777/)

![](img/PrestoDB/4.png)

### 5、安装客户端

```shell
mv presto-cli-0.283-executable.jar presto
chmod 777 presto
./presto --server localhost:7777 --catalog hive --schema default
```

## 六、添加数据源和使用

### 1、hive

```shell
mkdir ./etc/catalog
vim ./etc/catalog/hive.properties
```

```shell
connector.name=hive-hadoop2
hive.metastore.uri=thrift://hadoop1:9083
hive.config.resources=/opt/datasophon/hadoop-3.3.3/etc/hadoop/core-site.xml,/opt/datasophon/hadoop-3.3.3/etc/hadoop/hdfs-site.xml
```

**查询时不指定catalog和schema**

```java
./presto --server localhost:7777
show catalogs;
show schemas in hive;
show tables in hive.default;
select * from hive.default.h7;
```

**查询时指定**

```java
./presto --server localhost:7777 --catalog hive --schema default
select * from h7;
```

### 2、java方式查询

```shell
<dependency>
    <groupId>com.facebook.presto</groupId>
    <artifactId>presto-jdbc</artifactId>
    <version>0.283</version>
</dependency>
```

```java
public class Main {
    public static void main(String[] args) throws SQLException {
        /*
            jdbc:presto://host:port
            jdbc:presto://host:port/catalog
            jdbc:presto://host:port/catalog/schema
        * */
        String url = "jdbc:presto://192.168.1.54:7777/hive/default";
        Connection connection = DriverManager.getConnection(url, "hive", null);
        Statement statement = connection.createStatement();
        String sql = "select * from h7";
        ResultSet rs = statement.executeQuery(sql);

        List<Map<String, Object>> list = new ArrayList<Map<String, Object>>();
        ResultSetMetaData md = rs.getMetaData();
        int columnCount = md.getColumnCount();
        while (rs.next()) {
            Map<String, Object> rowData = new HashMap<String, Object>();
            for (int i = 1; i <= columnCount; i++) {
                rowData.put(md.getColumnName(i), rs.getObject(i));
            }
            list.add(rowData);
        }

        System.out.println(list);
    }
}
```

### 3、mysql

```java
vim ./etc/catalog/mysql.properties
```

```java
connector.name=mysql
connection-url=jdbc:mysql://192.168.1.54:3306
connection-user=root
connection-password=123456
```

## 六、优化

### 1、如何加快在Presto上的数据统计

**很多的时候，在Presto上对数据库跨库查询，例如Mysql数据库。这个时候Presto的做法是从MySQL数据库端拉取最基本的数据，然后再去做进一步的处理，例如统计等聚合操作。**
举个栗子：

**SELECT count(id) FROM table_1 WHERE condition=1;**

**上面的SQL语句会分为3个步骤进行：**

1. **Presto发起到Mysql数据库进行查询**
2. **SELECT id FROM table_1 WHERE condition=1;**
3. **对结果进行count计算**
4. **返回结果**

**所以说，对于Presto来说，其跨库查询的瓶颈是在数据拉取这个步骤。若要提高数据统计的速度，可考虑把Mysql中相关的数据表定期转移到HDFS中，并转存为高效的列式存储格式ORC。**

**所以定时归档是一个很好的选择，这里还要注意，在归档的时候我们要选择一个归档字段，如果是按日归档，我们可以用日期作为这个字段的值，采用yyyyMMdd的形式，例如20180123.**

**一般创建归档数据库的SQL语句如下：**

```shell
CREATE TABLE IF NOT EXISTS table_1 ( id INTEGER, ........ partition_date INTEGER )WITH ( format = 'ORC', partitioned_by = ARRAY['partition_date'] );
```

**查看创建的库结构：**

```shell
SHOW CREATE TABLE table_1; /*Only Presto*/
```

**带有分区的表创建完成之后，每天只要更新分区字段****partition_date**就可以了，聪明的Presto就能将数据放置到规划好的分区了。

**如果要查看一个数据表的分区字段是什么，可以下面的语句：**

```shell
SHOW PARTITIONS FROM table_1 /*Only Presto*/
```

### 2、查询条件中尽量带上分区字段进行过滤

**如果数据被规当到HDFS中，并带有分区字段。在每次查询归档表的时候，要带上分区字段作为过滤条件，这样可以加快查询速度。因为有了分区字段作为查询条件，就能帮助Presto避免全区扫描，减少Presto需要扫描的HDFS的文件数。**

### 3、多多使用WITH语句

**使用Presto分析统计数据时，可考虑把多次查询合并为一次查询，用Presto提供的子查询完成。**
这点和我们熟知的MySQL的使用不是很一样。
例如：

```shell
WITH subquery_1 AS (
    SELECT a1, a2, a3 
    FROM Table_1 
    WHERE a3 between 20180101 and 20180131
),               /*子查询subquery_1,注意：多个子查询需要用逗号分隔*/
subquery_2 AS (
    SELECT b1, b2, b3
    FROM Table_2
    WHERE b3 between 20180101 and 20180131
)                /*最后一个子查询后不要带逗号，不然会报错。*/        
SELECT 
    subquery_1.a1, subquery_1.a2, 
    subquery_2.b1, subquery_2.b2
FROM subquery_1
    JOIN subquery_2
    ON subquery_1.a3 = subquery_2.b3;
```

### 4、利用子查询，减少读表的次数，尤其是大数据量的表

**具体做法是，将使用频繁的表作为一个子查询抽离出来，避免多次read。**

### 5、只查询需要的字段

**一定要避免在查询中使用 ** **SELECT ** ***这样的语句，换位思考，如果让你去查询数据是不是告诉你的越具体，工作效率越高呢。**

**对于我们的数据库而言也是这样，任务越明确，工作效率越高。**

**对于要查询全部字段的需求也是这样，没有偷懒的捷径，把它们都写出来。**

### 6、Join查询优化

**Join左边尽量放小数据量的表，而且最好是重复关联键少的表**

### 7、字段名引用

**Presto中的字段名引用使用双引号分割，这个要区别于MySQL的反引号** **`** **。**
当然，你可以不加这个双引号。

### 8、时间函数

**对于timestamp，需要进行比较的时候，需要添加timestamp关键字，而MySQL中对timestamp可以直接进行比较。**

```shell
/*MySQL的写法*/
SELECT t FROM a WHERE t > '2017-01-01 00:00:00'; 

/*Presto中的写法*/
SELECT t FROM a WHERE t > timestamp '2017-01-01 00:00:00';
```

### 9、MD5函数的使用

**Presto中MD5函数传入的是binary类型，返回的也是binary类型，要对字符串进行MD5操作时，需要转换.**

```shell
SELECT to_hex(md5(to_utf8('1212')));
```

### 10、不支持INSERT OVERWRITE语法

**Presto中不支持insert overwrite语法，只能先delete，然后insert into。**

### 11、ORC格式

**Presto中对ORC文件格式进行了针对性优化，但在impala中目前不支持ORC格式的表，hive中支持ORC格式的表，所以想用列式存储的时候可以优先考虑ORC格式。**

### 12、PARQUET格式

**Presto目前支持parquet格式，支持查询，但不支持insert。**
