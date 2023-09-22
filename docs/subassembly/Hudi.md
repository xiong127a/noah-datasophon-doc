---
id: Hudi
sidebar_position: 2
title: Hudi
tags:
  - Hudi
---
## 一、简介

**Apache Hudi（Hadoop Upserts Delete and Incremental）是下一代流数据湖平台。Apache Hudi将核心仓库和数据库功能直接引入数据湖。Hudi提供了表、事务、高效upserts/delete、高级索引、流摄取服务、数据集群/压缩优化和并发，同时保持数据的开源文件格式。**

**Apache Hudi不仅非常适合于流工作负载，而且还允许创建高效的增量批处理管道。**

**Apache Hudi可以轻松地在任何云存储平台上使用。Hudi的高级性能优化，使分析工作负载更快的任何流行的查询引擎，包括Apache Spark、Flink、Presto、Trino、Hive等。**

![](img/Hudi/1.png)

### 特性

* **Hudi 本身不存储数据，仅仅管理数据，借助外部存储引擎存储数据，比如HDFS、S3。**
* **Hudi 也不分析数据，需要使用计算分析引擎，查询和保存数据，比如Spark或Flink。**
* **可插拔索引机制支持快速Upsert/Delete。**
* **支持增量拉取表变更以进行处理。**
* **支持事务提交及回滚，并发控制。**
* **支持Spark、Presto、Trino、Hive、Flink等引擎的SQL读写。**
* **自动管理小文件，数据聚簇，压缩，清理。**
* **流式摄入，内置CDC源和工具。**
* **内置可扩展存储访问的元数据跟踪。**
* **向后兼容的方式实现表结构变更的支持。**

### 使用场景

**1** **）近实时写入**

* **减少碎片化工具的使用。**
* **CDC 增量导入 RDBMS 数据。**
* **限制小文件的大小和数量。**

**2** **）近实时分析**

* **相对于秒级存储（Druid, OpenTSDB），节省资源。**
* **提供分钟级别时效性，支撑更高效的查询。**
* **Hudi作为lib，非常轻量。**

**3** **）增量 ****pipeline**

* **区分arrivetime和event time处理延迟数据。**
* **更短的调度interval减少端到端延迟（小时 -> 分钟） => Incremental Processing。**

**4** **）增量导出**

* **替代部分Kafka的场景，数据导出到在线服务存储 e.g. ES。**

---

## 二、核心概念

### 2.1、基本概念

#### 2.1.1时间轴

![](img/Hudi/2.png)

**Hudi的核心是维护表上在不同的** **即时时间（instants）** **执行的所有操作的** **时间轴（timeline）** **，这有助于提供表的即时视图，同时还有效地支持按到达顺序检索数据。**

**简单来说就是这个表在什么时间做了什么操作，这个操作的状态是什么** **。**

**一个instant由以下三个部分组成：**

**1）Instant action：** **在表上可执行的操作类型**

* **COMMITS：一次commit表示将一批数据原子性地写入一个表。**
* **CLEANS：清除表中不再需要的旧版本文件的后台活动。**
* **DELTA_COMMIT：增量提交指的是将一批数据原子性地写入一个MergeOnRead类型的表，其中部分或所有数据可以写入增量日志。**
* **COMPACTION：合并Hudi内部差异数据结构的后台活动，例如:将更新操作从基于行的log日志文件合并到列式存储的数据文件。在内部，COMPACTION体现为timeline上的特殊提交。**
* **ROLLBACK：表示当commit/delta_commit不成功时进行回滚，其会删除在写入过程中产生的部分文件。**
* **SAVEPOINT：将某些文件组标记为已保存，以便其不会被删除。在发生灾难需要恢复数据的情况下，它有助于将数据集还原到时间轴上的某个点。**

**2）Instant time：** **操作的时间**

* **通常是一个时间戳（例如：20190117010349），它按照动作开始时间的顺序单调增加。**

**3）State：** **操作的状态**

* **REQUESTED：表示某个action已经调度，但尚未执行。**
* **INFLIGHT：表示action当前正在执行。**
* **COMPLETED：表示timeline上的action已经完成。**

**4** **）两个时间概念**

**区分两个重要的时间概念：**

* **Arrival time: 数据到达 Hudi 的时间，commit time。**
* **Event time: record 中记录的时间。**

![](img/Hudi/3.png)

**上图中采用时间（小时）作为分区字段，从10:00 开始陆续产生各种 commits，10:20 来了一条 9:00 的数据，根据event time该数据仍然可以落到 9:00 对应的分区，通过 timeline 直接消费 10:00 （commit time）之后的增量更新（只消费有新commits 的 group），那么这条延迟的数据仍然可以被消费到。**

#### 2.1.2文件布局**（File Layout）**

**Hudi将一个表映射为如下文件结构：**

![](img/Hudi/4.png)

**Hudi存储分为两个部分：**

1. **元数据：.hoodie目录对应着表的元数据信息，包括表的版本管理（Timeline）、归档目录（存放过时的instant也就是版本），一个instant记录了一次提交（commit）的行为、时间戳和状态，Hudi以时间轴的形式维护了在数据集上执行的所有操作的元数据；**
2. **数据：以分区方式存放数据；分区里面存放着Base File（.parquet）和Log File（.log.*）；**

![](img/Hudi/5.png)

1. **Hudi将数据表组织成分布式文件系统基本路径（basepath）下的目录结构**
2. **表被划分为多个分区，这些分区是包含该分区的数据文件的文件夹**
3. **在每个分区中，文件被组织成文件组，由文件ID唯一标识**
4. **每个文件组包含几个文件片（FileSlice）**
5. **每个文件片包含：**
   
   1. **一个基本文件(.parquet)：在某个commit/compaction即时时间（instant time）生成的（MOR可能没有）**
   2. **多个日志文件(.log.*)，这些日志文件包含自生成基本文件以来对基本文件的插入/更新（COW没有）**
6. **Hudi采用了多版本并发控制(Multiversion Concurrency Control, MVCC)**
   
   1. **compaction操作：合并日志和基本文件以产生新的文件片**
   2. **clean操作：清除不使用的/旧的文件片以回收文件系统上的空间**
   3. ![](img/Hudi/6.png)
7. **Hudi的base file（parquet 文件）在 footer 的 meta 去记录了 record key 组成的 BloomFilter，用于在 file based index 的实现中实现高效率的 key contains 检测。只有不在 BloomFilter 的 key 才需要扫描整个文件消灭假阳。**
8. **Hudi 的 log （avro 文件）是自己编码的，通过积攒数据 buffer 以 LogBlock 为单位写出，每个 LogBlock 包含 magic number、size、content、footer 等信息，用于数据读、校验和过滤。**
   
   1. ![](img/Hudi/7.png)

#### 2.1.3、**索引（Index）**

##### **1）原理**

**Hudi通过索引机制提供高效的upserts，具体是将给定的hoodie key(record key + partition path)与文件id（文件组）建立唯一映射。这种映射关系，数据第一次写入文件后保持不变，所以，一个 FileGroup 包含了一批 record 的所有版本记录。Index 用于区分消息是 INSERT 还是 UPDATE。**

![](img/Hudi/8.png)

**Hudi 为了消除不必要的读写，引入了索引的实现。在有了索引之后，更新的数据可以快速被定位到对应的 File Group。上图为例，白色是基本文件，黄色是更新数据，有了索引机制，可以做到：避免读取不需要的文件、避免更新不必要的文件、无需将更新数据与历史数据做分布式关联，只需要在 File Group 内做合并。**

##### **2）索引选项**

| **I****ndex****类型** | **原理**                                                                                                                                            | **优点**                                                     | **缺点**                             |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------- |
| **Bloom Index**                         | **默认配置，使用布隆过滤器来判断记录存在与否，也可选使用**record key**的范围裁剪需要的文件**                                                              | **效率高，不依赖外部系统，数据和索引保持一致性**                   | **因假阳性问题，还需回溯原文件再查找一遍** |
| **Simple Index**                        | **把**update/delete**操作的新数据和老数据进行**join                                                                                                       | **实现最简单，无需额外的资源**                                     | **性能比较差**                             |
| **HBase Index**                         | **把**index**存放在**HBase**里面。在插入**File Group**定位阶段所有**task**向**HBase**发送**Batch Get**请求，获取**Record Key**的**Mapping**信息**         | **对于小批次的**keys**，查询效率高**                               | **需要外部的系统，增加了运维压力**         |
| **Flink State-based Index**             | **HUDI**在**0.8.0**版本中实现的**Flink witer**，采用了**Flink**的**state**作为底层的**index**存储，每个**records**在写入之前都会先计算目标**bucket ID**。 | **不同于**BloomFilter Index**，避免了每次重复的文件**index**查找** | **需要进行flink状态调优**                  |

**注意：Flink只有一种state based index（和bucket_index），其他index是Spark可选配置。**

##### **3）全局索引与非全局索引**

**全局索引：**

**全局索引在全表的所有分区范围下强制要求键的唯一性，也就是确保对给定的键有且只有一个对应的记录。全局索引提供了更强的保证，但是随着表增大，update/delete 操作损失的性能越高，因此更适用于小表。**

**非全局索引：**

**默认的索引实现，只能保证数据在分区的唯一性。非全局索引依靠写入器为同一个记录的update/delete提供一致的分区路径，同时大幅提高了效率，更适用于大表。**

**从index的维护成本和写入性能的角度考虑，维护一个global index的难度更大，对写入性能的影响也更大，所以需要non-global index。**

**HBase索引本质上是一个全局索引，bloom和simple index都有全局选项：**

* **hoodie.index.type=GLOBAL_BLOOM**
* **hoodie.index.type=GLOBAL_SIMPLE**

**不同的索引支持：**

* **Bloom index:全局或非全局**
* **Simple index:**全局或非全局
* **Hbase index:全局**

##### **4）索引的选择策略**

**（** **1）对事实表的延迟更新**

**许多公司会在NoSQL数据存储中存放大量的交易数据。例如共享出行的行程表、股票买卖记录的表、和电商的订单表。这些表通常一直在增长，且大部分的更新随机发生在较新的记录上，而对旧记录有着长尾分布型的更新。这通常是源于交易关闭或者数据更正的延迟性。换句话说，大部分更新会发生在最新的几个分区上而小部分会在旧的分区。**

![](img/Hudi/9.png)

**对于这样的作业模式，布隆索引就能表现地很好，因为查询索引可以靠设置得当的布隆过滤器来裁剪很多数据文件。另外，如果生成的键可以以某种顺序排列，参与比较的文件数会进一步通过范围裁剪而减少。Hudi用所有文件的键域来构造区间树，这样能来高效地依据输入的更删记录的键域来排除不匹配的文件。**

**为了高效地把记录键和布隆过滤器进行比对，即尽量减少过滤器的读取和均衡执行器间的工作量，Hudi缓存了输入记录并使用了自定义分区器和统计规律来解决数据的偏斜。有时，如果布隆过滤器的假阳性率过高，查询会增加数据的打乱操作。Hudi支持动态布隆过滤器（设置hoodie.bloom.index.filter.type=DYNAMIC_V0）。它可以根据文件里存放的记录数量来调整大小从而达到设定的假阳性率。**

**（2）对事件表的去重**

**事件流无处不在。从Apache Kafka或其他类似的消息总线发出的事件数通常是事实表大小的10-100倍。事件通常把时间（到达时间、处理时间）作为首类处理对象，比如物联网的事件流、点击流数据、广告曝光数等等。由于这些大部分都是仅追加的数据，插入和更新只存在于最新的几个分区中。由于重复事件可能发生在整个数据管道的任一节点，在存放到数据湖前去重是一个常见的需求。**

![](img/Hudi/10.png)

**总的来说，低消耗去重是一个非常有挑战的工作。虽然可以用一个键值存储来实现去重（即HBase索引），但索引存储的消耗会随着事件数增长而线性增长以至于变得不可行。事实上，有范围裁剪功能的布隆索引是最佳的解决方案。我们可以利用作为首类处理对象的时间来构造由事件时间戳和事件id（event_ts+event_id)组成的键，这样插入的记录就有了单调增长的键。这会在最新的几个分区里大幅提高裁剪文件的效益。**

**（3）对维度表的随机更删**

![](img/Hudi/11.png)

**正如之前提到的，如果范围比较不能裁剪许多文件的话，那么布隆索引并不能带来很好的效益。在这样一个随机写入的作业场景下，更新操作通常会触及表里大多数文件从而导致布隆过滤器依据输入的更新对所有文件标明阳性。最终会导致，即使采用了范围比较，也还是检查了所有文件。使用简单索引对此场景更合适，因为它不采用提前的裁剪操作，而是直接和所有文件的所需字段连接。如果额外的运维成本可以接受的话，也可以采用**HBase**索引，其对这些表能提供更加优越的查询效率。**

**当使用全局索引时，也可以考虑通过设置hoodie.bloom.index.update.partition.path=true或hoodie.simple.index.update.partition.path=true来处理 的情况；例如对于以所在城市分区的用户表，会有用户迁至另一座城市的情况。这些表也非常适合采用Merge-On-Read表型。**

#### 2.1.4 **表类型（Table Types）**

##### **1）Copy On Write**

**在COW表中，只有数据文件/基本文件（.parquet）,没有增量日志文件（.log.*）。**

**对每一个新批次写入都将创建相应数据文件的新版本（新的**FileSlice**），新版本文件包括旧版本文件的记录以及来自传入批次的记录（全量最新）。**

**假设我们有3 个文件组，其中包含如下数据文件。**

![](img/Hudi/12.png)

**我们进行一批新的写入，在索引后，我们发现这些记录与File group 1 和File group 2 匹配，然后有新的插入，我们将为其创建一个新的文件组（File group 4）。**

![](img/Hudi/13.png)

**因此data_file1 和 data_file2 都将创建更新的版本，data_file1 V2 是data_file1 V1 的内容与data_file1 中传入批次匹配记录的记录合并。**

**由于在写入期间进行合并，COW 会产生一些写入延迟。但是COW 的优势在于它的简单性，不需要其他表服务（如压缩），也相对容易调试。**

##### **2）Merge On Read**

**MOR表中，包含列存的基本文件（.parquet）和行存的增量日志文件（基于行的avro格式，.log.*）。**

**顾名思义，MOR表的合并成本在读取端。因此在写入期间我们不会合并或创建较新的数据文件版本。标记/索引完成后，对于具有要更新记录的现有数据文件，Hudi 创建增量日志文件并适当命名它们，以便它们都属于一个文件组。**

![](img/Hudi/14.png)

**读取端将实时合并基本文件及其各自的增量日志文件。每次的读取延迟都比较高（因为查询时进行合并），所以Hudi 使用压缩机制来将数据文件和日志文件合并在一起并创建更新版本的数据文件。**

![](img/Hudi/15.png)

**用户可以选择内联或异步模式运行压缩。Hudi也提供了不同的压缩策略供用户选择，最常用的一种是基于提交的数量。例如可以将压缩的最大增量日志配置为 4。这意味着在进行 4 次增量写入后，将对数据文件进行压缩并创建更新版本的数据文件。压缩完成后，读取端只需要读取最新的数据文件，而不必关心旧版本文件。**

**MOR表的写入行为，依据 index 的不同会有细微的差别：**

* **对于BloomFilter 这种无法对 log file 生成 index 的索引方案，对于 INSERT 消息仍然会写 base file （parquet format），只有 UPDATE 消息会 append log 文件（因为 base file 已经记录了该 UPDATE 消息的 FileGroup ID）。**
* **对于可以对log file 生成 index 的索引方案，例如 Flink writer 中基于 state 的索引，每次写入都是 log format，并且会不断追加和 roll over。**

##### **3）COW与MOR的对比**

|                         | **CopyOnWrite**             | **MergeOnRead**    |
| ------------------------- | ----------------------------------- | -------------------------- |
| **数据延迟**            | **高**                            | **低**                   |
| **查询延迟**            | **低**                            | **高**                   |
| **Update(I/O)**更新成本 | **高（重写整个**Parquet**文件）** | **低（追加到增量日志）** |
| **Parquet**文件大小     | **低（更新成本**I/O**高）**       | **较大（低更新成本）**   |
| **写放大**              | **大**                            | **低（取决于压缩策略）** |

**建议：COW表更适合批处理，MOR表批流都可以**

#### 2.1.5 **查询类型（Query Types）**

##### **1）Snapshot Queries、全量最新数据**

**快照查询，可以查询指定commit/delta commit即时操作后表的最新快照。**

**在读时合并（**MOR**）表的情况下，它通过即时合并最新文件片的基本文件和增量文件来提供近实时表（几分钟）。**

**对于写时复制（**COW**），它可以替代现有的**parquet**表（或相同基本文件类型的表），同时提供**upsert/delete**和其他写入方面的功能，可以理解为查询最新版本的**Parquet**数据文件。**

**下图是COW的快照查询：**

![](img/Hudi/16.png)

##### **2）Incremental Queries、指定commit后新增的数据**

**增量查询，可以查询给定commit/delta commit即时操作以来新写入的数据。有效的提供变更流来启用增量数据管道。**

##### **3）Read Optimized Queries**

**读优化查询，可查看给定的**commit/compact**即时操作的表的最新快照。仅将最新文件片的基本**/**列文件暴露给查询，并保证与非**Hudi**表相同的列查询性能。**

**和快照的区别是，**cow**表相同，但是**MOR**表来说，可能查询到的并不是最新的数据，只查询**compact**合并后的**parquet**文件数据，**compact**之后新提交的**.log**文件数据并不会读取。**

**下图是MOR表的快照查询与读优化查询的对比：**

![](img/Hudi/17.png)

**Read Optimized Queries是对Merge On Read表类型快照查询的优化。**

|              | **Snapshot**                              | **Read Optimized**     |
| -------------- | ------------------------------------------------- | ------------------------------ |
| **数据延迟** | **低**                                          | **高**                       |
| **查询延迟** | **高（合并列式基础文件**+**行式增量日志文件）** | **低**(**原始列式基础文件**) |

##### **4）不同表支持的查询类型**

![](img/Hudi/18.png)

![](img/Hudi/19.png)

![](img/Hudi/20.png)

### 3.1、数据写

#### 3.1.1 写操作

1. **UPSERT：默认行为，数据先通过 index 打标(INSERT/UPDATE)，有一些启发式算法决定消息的组织以优化文件的大小 => CDC 导入**
2. **INSERT：跳过 index，写入效率更高 => Log Deduplication**
3. **BULK_INSERT：写排序，对大数据量的 Hudi 表初始化友好，对文件大小的限制 best effort（写 HFile）**

#### 3.1.2 **写流程（UPSERT）**

**1**  **）** **Copy On Write**

1. **先对 records 按照 record key 去重**
2. **首先对这批数据创建索引 (HoodieKey => HoodieRecordLocation)；通过索引区分哪些 records 是 update，哪些 records 是 insert（key 第一次写入）**
3. **对于 update 消息，会直接找到对应 key 所在的最新 FileSlice 的 base 文件，并做 merge 后写新的 base file (新的 FileSlice)**
4. **对于 insert 消息，会扫描当前 partition 的所有 SmallFile（小于一定大小的 base file），然后 merge 写新的 FileSlice；如果没有 SmallFile，直接写新的 FileGroup + FileSlice**

**2**  **）** **Merge On Read**

1. **先对 records 按照 record key 去重（可选）**
2. **首先对这批数据创建索引 (HoodieKey => HoodieRecordLocation)；通过索引区分哪些 records 是 update，哪些 records 是 insert（key 第一次写入）**
3. **如果是 insert 消息，如果 log file 不可建索引（默认），会尝试 merge 分区内最小的 base file （不包含 log file 的 FileSlice），生成新的 FileSlice；如果没有 base file 就新写一个 FileGroup + FileSlice + base file；如果  log file 可建索引，尝试 append 小的 log file，如果没有就新写一个  FileGroup + FileSlice + base file**
4. **如果是 update 消息，写对应的 file group + file slice，直接 append 最新的 log file（如果碰巧是当前最小的小文件，会 merge base file，生成新的 file slice）**
5. **log file 大小达到阈值会 roll over 一个新的**

#### 3.1.3 **写流程（INSERT）**

**1**  **）** **Copy On Write**

1. **先对 records 按照 record key 去重（可选）**
2. **不会创建 Index**
3. **如果有小的 base file 文件，merge base file，生成新的 FileSlice + base file，否则直接写新的 FileSlice + base file**

**2**  **）** **Merge On Read**

1. **先对 records 按照 record key 去重（可选）**
2. **不会创建 Index**
3. **如果 log file 可索引，并且有小的 FileSlice，尝试追加或写最新的 log file；如果 log file 不可索引，写一个新的 FileSlice + base file**

#### 3.1.4 **写流程（INSERT OVERWRITE）**

**在同一分区中创建新的文件组集。现有的文件组被标记为"删除"。根据新记录的数量创建新的文件组**

**1**  **）** **COW**

| **在插入分区之前**                                 | **插入相同数量的记录覆盖**                                                                             | **插入覆盖更多的记录**                                                                                                                                    | **插入重写****1****条记录**                                          |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **分区包含**file1-t0.parquet**，**file2-t0.parquet**。** | **分区将添加**file3-t1.parquet**，**file4-t1.parquet**。**file1, file2**在**t1**后的元数据中被标记为无效。** | **分区将添加**file3-t1.parquet**，**file4-t1.parquet**，**file5-t1.parquet**，**...**，**fileN-t1.parquet**。**file1, file2**在**t1**后的元数据中被标记为无效** | **分区将添加**file3-t1.parquet**。**file1, file2**在**t1**后的元数据中被标记为无效。** |

**2**  **）** **MOR**

| **在插入分区之前**                                               | **插入相同数量的记录覆盖**                                                               | **插入覆盖更多的记录**                                                                                 | **插入重写****1****条记录**                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **分区包含**file1-t0.parquet**，**file2-t0.parquet**。**.file1-t00.log | **file3-t1.parquet**，**file4-t1.parquet**。**file1, file2**在**t1**后的元数据中被标记为无效。 | **file3-t1.parquet,**file4-t1.parquet**...**fileN-t1.parquet**file1, file2**在**t1**后的元数据中被标记为无效 | **分区将添加**file3-t1.parquet**。**file1, file2**在**t1**后的元数据中被标记为无效。** |

**3）优点**

1. **COW和MOR在执行方面非常相似。不干扰MOR的compaction。**
2. **减少parquet文件大小。**
3. **不需要更新关键路径中的外部索引。索引实现可以检查文件组是否无效（类似于在HBaseIndex中检查commit是否无效的方式）。**
4. **可以扩展清理策略，在一定的时间窗口后删除旧文件组。**

**4** **）缺点**

1. **需要转发以前提交的元数据。**
   
   1. **在t1，比如file1被标记为无效，我们在t1.commit中存储 "invalidFiles=file1"(或者在MOR中存储deltacommit)**
   2. **在t2，比如file2也被标记为无效。我们转发之前的文件，并在t2.commit中标记 "invalidFiles=file1, file2"（或MOR的deltacommit）**
2. **忽略磁盘中存在的parquet文件也是Hudi的一个新行为, 可能容易出错,我们必须认识到新的行为，并更新文件系统的所有视图来忽略它们。这一点可能会在实现其他功能时造成问题。**

#### 3.1.5 **Key 生成策略**

**用来生成HoodieKey（record key + partition path），目前支持以下策略：**

* **支持多个字段组合record keys**
* **支持多个字段组合的parition path （可定制时间格式，Hive style path name）**
* **非分区表**

#### 3.1.6 删除策略

1. **逻辑删：将 value 字段全部标记为 null**
2. **物理删：**
   1. **通过 OPERATION_OPT_KEY  删除所有的输入记录**
   2. **配置 PAYLOAD_CLASS_OPT_KEY = org.apache.hudi.EmptyHoodieRecordPayload 删除所有的输入记录**
   3. **在输入记录添加字段：_hoodie_is_deleted**

#### 3.1.7 总结

**通过对写流程的梳理可以了解到 Apache Hudi 相对于其他数据湖方案的核心优势：**

1. **写入过程充分优化了文件存储的小文件问题，Copy On Write 写会一直将一个 bucket （FileGroup）的 base 文件写到设定的阈值大小才会划分新的 bucket；Merge On Read 写在同一个 bucket 中，log file 也是一直 append 直到大小超过设定的阈值 roll over。**
2. **对 UPDATE 和 DELETE 的支持非常高效，一条 record 的整个生命周期操作都发生在同一个 bucket，不仅减少小文件数量，也提升了数据读取的效率（不必要的 join 和 merge）。**

### 3.2 数据读

#### 3.2.1 Snapshot读

**读取所有 partiiton 下每个 FileGroup 最新的 FileSlice 中的文件，Copy On Write 表读 parquet 文件，Merge On Read 表读 parquet + log 文件**

#### 3.2.2 Incremantal读

[https://hudi.apache.org/docs/querying_data.html#spark-incr-query](https://hudi.apache.org/docs/querying_data.html#spark-incr-query)

**当前的 Spark data source 可以指定消费的起始和结束 commit 时间，读取 commit 增量的数据集。但是内部的实现不够高效：拉取每个 commit 的全部目标文件再按照系统字段 _hoodie_commit_time_  apply 过滤条件。**

#### 3.2.3 Streaming读

**0.8.0 版本的 HUDI Flink writer 支持实时的增量订阅，可用于同步 CDC 数据，日常的数据同步 ETL pipeline。Flink 的 streaming 读做到了真正的流式读取，source 定期监控新增的改动文件，将读取任务下派给读 task。**

#### 3.2.4 Compaction

* **没有 base file：走 copy on write insert 流程，直接 merge 所有的 log file 并写 base file**
* **有 base file：走 copy on write upsert 流程，先读 log file 建 index，再读 base file，最后读 log file 写新的 base file**

**Flink 和 Spark streaming 的 writer 都可以 apply 异步的 compaction 策略，按照间隔 commits 数或者时间来触发 compaction 任务，在独立的 pipeline 中执行。**

## 三、编译安装（0.13.0）

### 1、修改根路径pom文件

**修改hadoop和hive版本**

![](img/Hudi/21.png)

### 2、pom里添加仓库位置

```shell
<repository>
    <id>nexus-aliyun</id>
    <name>nexus-aliyun</name>
    <url>http://maven.aliyun.com/nexus/content/groups/public/</url>
    <releases>
    <enabled>true</enabled>
    </releases>
    <snapshots>
    <enabled>false</enabled>
    </snapshots>
</repository>
```

### 3、修改类**HiveAvroSerializer**

**在Hive3中Date类型序列化器的入参发生改变，Hudi中依赖的是低版本的Hive，这里需要做一些修改**

![](img/Hudi/22.png)

### 4、**修改**packaging/**hudi-spark-bundle的pom文件**

**hive相关的依赖都作了移除，同时增加了hudi版本的相关依赖**

```shell
<!-- Hive -->
    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-service</artifactId>
      <version>${hive.version}</version>
      <scope>${spark.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <artifactId>servlet-api</artifactId>
          <groupId>javax.servlet</groupId>
        </exclusion>
        <exclusion>
          <artifactId>guava</artifactId>
          <groupId>com.google.guava</groupId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.pentaho</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-service-rpc</artifactId>
      <version>${hive.version}</version>
      <scope>${spark.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>javax.servlet</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet.jsp</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-jdbc</artifactId>
      <version>${hive.version}</version>
      <scope>${spark.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>javax.servlet</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet.jsp</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-metastore</artifactId>
      <version>${hive.version}</version>
      <scope>${spark.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>org.apache.hbase</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.datanucleus</groupId>
          <artifactId>datanucleus-core</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet.jsp</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <artifactId>guava</artifactId>
          <groupId>com.google.guava</groupId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-common</artifactId>
      <version>${hive.version}</version>
      <scope>${spark.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty.orbit</groupId>
          <artifactId>javax.servlet</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

 <!-- 增加hudi配置版本的jetty -->
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-server</artifactId>
      <version>${jetty.version}</version>
    </dependency>
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-util</artifactId>
      <version>${jetty.version}</version>
    </dependency>
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-webapp</artifactId>
      <version>${jetty.version}</version>
    </dependency>
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-http</artifactId>
      <version>${jetty.version}</version>
    </dependency>
```

### 5、**修改packaging/****hudi-utilities-bundle**的pom文件

**这里除了移除hive的jetty和增加了hudi版本的相关依赖外还增加hudi common和hudi client common的依赖**

```shell
<!-- Hive -->
    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-service</artifactId>
      <version>${hive.version}</version>
      <scope>${utilities.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>org.apache.hbase</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <artifactId>servlet-api</artifactId>
          <groupId>javax.servlet</groupId>
        </exclusion>
        <exclusion>
          <artifactId>guava</artifactId>
          <groupId>com.google.guava</groupId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.pentaho</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-service-rpc</artifactId>
      <version>${hive.version}</version>
      <scope>${utilities.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>javax.servlet</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet.jsp</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-jdbc</artifactId>
      <version>${hive.version}</version>
      <scope>${utilities.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>javax.servlet</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet.jsp</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-metastore</artifactId>
      <version>${hive.version}</version>
      <scope>${utilities.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>org.apache.hbase</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.datanucleus</groupId>
          <artifactId>datanucleus-core</artifactId>
        </exclusion>
        <exclusion>
          <groupId>javax.servlet.jsp</groupId>
          <artifactId>*</artifactId>
        </exclusion>
        <exclusion>
          <artifactId>guava</artifactId>
          <groupId>com.google.guava</groupId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>${hive.groupid}</groupId>
      <artifactId>hive-common</artifactId>
      <version>${hive.version}</version>
      <scope>${utilities.bundle.hive.scope}</scope>
      <exclusions>
        <exclusion>
          <groupId>org.eclipse.jetty.orbit</groupId>
          <artifactId>javax.servlet</artifactId>
        </exclusion>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

 <!-- 增加hudi配置版本的jetty -->
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-server</artifactId>
      <version>${jetty.version}</version>
    </dependency>
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-util</artifactId>
      <version>${jetty.version}</version>
    </dependency>
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-webapp</artifactId>
      <version>${jetty.version}</version>
    </dependency>
    <dependency>
      <groupId>org.eclipse.jetty</groupId>
      <artifactId>jetty-http</artifactId>
      <version>${jetty.version}</version>
    </dependency>

    <!--增加hudi common和hudi client common的依赖-->
    <dependency>
      <groupId>org.apache.hudi</groupId>
      <artifactId>hudi-common</artifactId>
      <version>${project.version}</version>
      <exclusions>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>

    <dependency>
      <groupId>org.apache.hudi</groupId>
      <artifactId>hudi-client-common</artifactId>
      <version>${project.version}</version>
      <exclusions>
        <exclusion>
          <groupId>org.eclipse.jetty</groupId>
          <artifactId>*</artifactId>
        </exclusion>
      </exclusions>
    </dependency>
```

### 6、修改packaging/hudi-flink-bundle/pom.xml

**在relocations标签中加入**

```shell
<relocation>
  <pattern>org.apache.parquet</pattern>
  <shadedPattern>${flink.bundle.shade.prefix}org.apache.parquet</shadedPattern>
</relocation>
```

### 7、编译

```shell
mvn clean package -DskipTests -Dcheckstyle.skip -Dspark3.1 -Dflink1.15 -Dscala-2.12 -Dhadoop.version=3.1.3 -Pflink-bundle-shade-hive3
```

## 四、使用，以datasophon平台为例

### 1、spark3.2

**编译包下载路径：**[https://repo1.maven.org/maven2/org/apache/hudi/](https://repo1.maven.org/maven2/org/apache/hudi/)

**将jar包 hudi-spark3.2-bundle_2.12-0.13.0.jar 添加到spark安装路径jars文件中**

**如果没有配置hive环境变量，手动拷贝hive-site.xml到spark的conf下。**

#### 1.1 命令行spark-shell

```shell
cd /opt/apps/spark/spark-3.2.2-bin-hadoop3.2
```

```shell
./bin/spark-shell \ 
  --conf 'spark.serializer=org.apache.spark.serializer.KryoSerializer' \ 
  --conf 'spark.sql.catalog.spark_catalog=org.apache.spark.sql.hudi.catalog.HoodieCatalog' \ 
  --conf 'spark.sql.extensions=org.apache.spark.sql.hudi.HoodieSparkSessionExtension'
```

##### 1.1.1 **设置表名，基本路径和数据生成器**

**不需要单独的建表。如果表不存在，第一批写表将创建该表。**

```shell
import org.apache.hudi.QuickstartUtils._
import scala.collection.JavaConversions._
import org.apache.spark.sql.SaveMode._
import org.apache.hudi.DataSourceReadOptions._
import org.apache.hudi.DataSourceWriteOptions._
import org.apache.hudi.config.HoodieWriteConfig._

val tableName = "hudi_trips_cow"
val basePath = "file:///tmp/hudi_trips_cow"
val dataGen = new DataGenerator
```

##### 1.1.2 **插入数据**

**新增数据，生成一些数据，将其加载到DataFrame中，然后将DataFrame写入Hudi表。**

```shell
val inserts = convertToStringList(dataGen.generateInserts(10))
val df = spark.read.json(spark.sparkContext.parallelize(inserts, 2))
df.write.format("hudi").
  options(getQuickstartWriteConfigs).
  option(PRECOMBINE_FIELD_OPT_KEY, "ts").
  option(RECORDKEY_FIELD_OPT_KEY, "uuid").
  option(PARTITIONPATH_FIELD_OPT_KEY, "partitionpath").
  option(TABLE_NAME, tableName).
  mode(Overwrite).
  save(basePath)
```

**Mode（overwrite）将覆盖重新创建表（如果已存在）。可以检查/tmp/hudi_trps_cow 路径下是否有数据生成。**

```shell
cd /tmp/hudi_trips_cow/
ls
americas asia
```

##### 1.1.3 **查询数据转换成DF**

```shell
val tripsSnapshotDF = spark.
  read.
  format("hudi").
  load(basePath)
tripsSnapshotDF.createOrReplaceTempView("hudi_trips_snapshot")
```

```shell
spark.sql("select fare, begin_lon, begin_lat, ts from  hudi_trips_snapshot where fare > 20.0").show()
```

```shell
spark.sql("select _hoodie_commit_time, _hoodie_record_key, _hoodie_partition_path, rider, driver, fare from  hudi_trips_snapshot").show()
```

##### 1.1.5 时间旅行查询（查询指定时间点的commit）

```shell
spark.read.
  format("hudi").
  option("as.of.instant", "20210728141108100").
  load(basePath)

spark.read.
  format("hudi").
  option("as.of.instant", "2021-07-28 14:11:08.200").
  load(basePath)

// 表示 "as.of.instant = 2021-07-28 00:00:00"
spark.read.
  format("hudi").
  option("as.of.instant", "2021-07-28").
  load(basePath)
```

##### 1.1.6 更新数据

**类似于插入新数据，使用数据生成器生成新数据对历史数据进行更新。将数据加载到DataFrame中并将DataFrame写入Hudi表中。**

```shell
val updates = convertToStringList(dataGen.generateUpdates(10))
val df = spark.read.json(spark.sparkContext.parallelize(updates, 2))
df.write.format("hudi").
  options(getQuickstartWriteConfigs).
  option(PRECOMBINE_FIELD_OPT_KEY, "ts").
  option(RECORDKEY_FIELD_OPT_KEY, "uuid").
  option(PARTITIONPATH_FIELD_OPT_KEY, "partitionpath").
  option(TABLE_NAME, tableName).
  mode(Append).
  save(basePath)
```

**注意：保存模式现在是Append。通常，除非是第一次创建表，否则请始终使用追加模式。现在再次查询数据将显示更新的行程数据。每个写操作都会生成一个用时间戳表示的新提交。查找以前提交中相同的_hoodie_record_keys在该表的_hoodie_commit_time、rider、driver字段中的变化。**

**查询更新后的数据，要重新加载该hudi表：**

```shell
val tripsSnapshotDF = spark.
  read.
  format("hudi").
  load(basePath)
tripsSnapshotDF1.createOrReplaceTempView("hudi_trips_snapshot")

spark.sql("select _hoodie_commit_time, _hoodie_record_key, _hoodie_partition_path, rider, driver, fare from  hudi_trips_snapshot").show()
```

##### 1.1.7 增量查询

**Hudi还提供了增量查询的方式，可以获取从给定提交时间戳以来更改的数据流。需要指定增量查询的beginTime，选择性指定endTime。如果我们希望在给定提交之后进行所有更改，则不需要指定endTime（这是常见的情况）。**

```shell
spark.
  read.
  format("hudi").
  load(basePath).
  createOrReplaceTempView("hudi_trips_snapshot")
```

```shell
val commits = spark.sql("select distinct(_hoodie_commit_time) as commitTime from  hudi_trips_snapshot order by commitTime").map(k => k.getString(0)).take(50)
val beginTime = commits(commits.length - 2)
```

```shell
val tripsIncrementalDF = spark.read.format("hudi").
  option(QUERY_TYPE_OPT_KEY, QUERY_TYPE_INCREMENTAL_OPT_VAL).
  option(BEGIN_INSTANTTIME_OPT_KEY, beginTime).
  load(basePath)
tripsIncrementalDF.createOrReplaceTempView("hudi_trips_incremental")
```

```shell
spark.sql("select `_hoodie_commit_time`, fare, begin_lon, begin_lat, ts from  hudi_trips_incremental where fare > 20.0").show()
```

**这将过滤出beginTime之后提交且fare>20的数据。**

**利用增量查询，我们能在批处理数据上创建streaming pipelines。**

#### 1.2 命令行 spark-sql

**需要先启动hive metastore**

```shell
/opt/apps/spark/spark-3.2.2-bin-hadoop3.2
```

```shell
./bin/spark-sql \
  --conf 'spark.serializer=org.apache.spark.serializer.KryoSerializer' \
  --conf 'spark.sql.catalog.spark_catalog=org.apache.spark.sql.hudi.catalog.HoodieCatalog' \
  --conf 'spark.sql.extensions=org.apache.spark.sql.hudi.HoodieSparkSessionExtension'
```

##### 1.2.1 创建cow表

```shell
create table hudi_cow_nonpcf_tbl (
  uuid int,
  name string,
  price double
) using hudi
tblproperties (
  type = 'cow',
  primaryKey = 'uuid'
);
```

**或者在已有的Hudi表上建表**

```shell
create table hudi_existing_tbl0 using hudi
location 'file:///tmp/hudi/dataframe_hudi_nonpt_table';
```

**或者CTAS方式**

```shell
create table hudi_ctas_cow_pt_tbl
using hudi
tblproperties (type = 'cow', primaryKey = 'id', preCombineField = 'ts')
partitioned by (dt)
as
select 1 as id, 'a1' as name, 10 as price, 1000 as ts, '2021-12-01' as dt;
```

##### 1.2.2 插入数据

```shell
insert into hudi_cow_nonpcf_tbl select 1, 'a1', 20;
```

**分区插入：**

```shell
insert into hudi_cow_pt_tbl partition (dt, hh)
select 1 as id, 'a1' as name, 1000 as ts, '2021-12-09' as dt, '10' as hh;
```

```shell
insert into hudi_cow_pt_tbl partition(dt = '2021-12-09', hh='11') select 2, 'a2', 1000;
```

**更新插入：**

```shell
-- 向指定preCombineKey的表插入数据，则写操作为upsert
insert into hudi_mor_tbl select 1, 'a1_1', 20, 1001;
select id, name, price, ts from hudi_mor_tbl;
1   a1_1    20.0    1001
```

**批量插入：**

```shell
-- 向指定preCombineKey的表插入数据，指定写操作为bulk_insert 
set hoodie.sql.bulk.insert.enable=true;
set hoodie.sql.insert.mode=non-strict;

insert into hudi_mor_tbl select 1, 'a1_2', 20, 1002;
select id, name, price, ts from hudi_mor_tbl;
1   a1_1    20.0    1001
1   a1_2    20.0    1002
```

##### 1.2.3 查询

```shell
select * from hudi_cow_nonpcf_tbl;
```

**时间旅行查询：**

**Hudi从0.9.0开始就支持时间旅行查询。Spark SQL方式要求Spark版本 3.2及以上。**

```shell
-- 关闭前面开启的bulk_insert
set hoodie.sql.bulk.insert.enable=false;

create table hudi_cow_pt_tbl1 (
  id bigint,
  name string,
  ts bigint,
  dt string,
  hh string
) using hudi
tblproperties (
  type = 'cow',
  primaryKey = 'id',
  preCombineField = 'ts'
 )
partitioned by (dt, hh)
location '/tmp/hudi/hudi_cow_pt_tbl1';


-- 插入一条id为1的数据
insert into hudi_cow_pt_tbl1 select 1, 'a0', 1000, '2021-12-09', '10';
select * from hudi_cow_pt_tbl1;

-- 修改id为1的数据
insert into hudi_cow_pt_tbl1 select 1, 'a1', 1001, '2021-12-09', '10';
select * from hudi_cow_pt_tbl1;

-- 基于第一次提交时间进行时间旅行
select * from hudi_cow_pt_tbl1 timestamp as of '20220307091628793' where id = 1;

-- 其他时间格式的时间旅行写法
select * from hudi_cow_pt_tbl1 timestamp as of '2022-03-07 09:16:28.100' where id = 1;

select * from hudi_cow_pt_tbl1 timestamp as of '2022-03-08' where id = 1;
```

##### 1.2.3 更新

**更新操作需要指定preCombineField。**

```shell
UPDATE tableIdentifier SET column = EXPRESSION(,column = EXPRESSION) [ WHERE boolExpression]
```

```shell
create table hudi_cow_pt_tbl (
  id bigint,
  name string,
  ts bigint,
  dt string,
  hh string
) using hudi
tblproperties (
  type = 'cow',
  primaryKey = 'id',
  preCombineField = 'ts'
 )
partitioned by (dt, hh)
location '/tmp/hudi/hudi_cow_pt_tbl';
```

```shell
insert into hudi_cow_pt_tbl partition (dt, hh)
select 1 as id, 'a1' as name, 1000 as ts, '2021-12-09' as dt, '10' as hh;
```

```shell
update hudi_cow_pt_tbl set name = 'a1_1'  where id = 1;
```

##### 1.2.4 **MergeInto**

```shell
MERGE INTO tableIdentifier AS target_alias
USING (sub_query | tableIdentifier) AS source_alias
ON <merge_condition>
[ WHEN MATCHED [ AND <condition> ] THEN <matched_action> ]
[ WHEN MATCHED [ AND <condition> ] THEN <matched_action> ]
[ WHEN NOT MATCHED [ AND <condition> ]  THEN <not_matched_action> ]

<merge_condition> =A equal bool condition 
<matched_action>  =
  DELETE  |
  UPDATE SET *  |
  UPDATE SET column1 = expression1 [, column2 = expression2 ...]
<not_matched_action>  =
  INSERT *  |
  INSERT (column1 [, column2 ...]) VALUES (value1 [, value2 ...])
```

```shell
-- 1、准备source表：非分区的hudi表，插入数据
create table merge_source (id int, name string, price double, ts bigint) using hudi
tblproperties (primaryKey = 'id', preCombineField = 'ts');
insert into merge_source values (1, "old_a1", 22.22, 2900), (2, "new_a2", 33.33, 2000), (3, "new_a3", 44.44, 2000);

merge into hudi_mor_tbl as target
using merge_source as source
on target.id = source.id
when matched then update set *
when not matched then insert *
;


-- 2、准备source表：分区的parquet表，插入数据
create table merge_source2 (id int, name string, flag string, dt string, hh string) using parquet;
insert into merge_source2 values (1, "new_a1", 'update', '2021-12-09', '10'), (2, "new_a2", 'delete', '2021-12-09', '11'), (3, "new_a3", 'insert', '2021-12-09', '12');

merge into hudi_cow_pt_tbl1 as target
using (
  select id, name, '2000' as ts, flag, dt, hh from merge_source2
) source
on target.id = source.id
when matched and flag != 'delete' then
 update set id = source.id, name = source.name, ts = source.ts, dt = source.dt, hh = source.hh
when matched and flag = 'delete' then delete
when not matched then
 insert (id, name, ts, dt, hh) values(source.id, source.name, source.ts, source.dt, source.hh)
;
```

##### 1.2.5 删除数据

```shell
DELETE FROM tableIdentifier [ WHERE BOOL_EXPRESSION]
```

```shell
delete from hudi_cow_nonpcf_tbl where uuid = 1;
```

##### 1.2.6 **覆盖数据**

* **使用INSERT_OVERWRITE类型的写操作覆盖分区表**
* **使用INSERT_OVERWRITE_TABLE类型的写操作插入覆盖非分区表或分区表（动态分区）**

```shell
insert overwrite hudi_cow_nonpcf_tbl select 99, 'a99', 20.0;
```

##### 1.2.7 修改表结构

```shell
-- Alter table name
ALTER TABLE oldTableName RENAME TO newTableName

-- Alter table add columns
ALTER TABLE tableIdentifier ADD COLUMNS(colAndType (,colAndType)*)

-- Alter table column type
ALTER TABLE tableIdentifier CHANGE COLUMN colName colName colType

-- Alter table properties
ALTER TABLE tableIdentifier SET TBLPROPERTIES (key = 'value')
```

##### 1.2.8 修改分区

```shell
-- Drop Partition
ALTER TABLE tableIdentifier DROP PARTITION ( partition_col_name = partition_col_val [ , ... ] )

-- Show Partitions
SHOW PARTITIONS tableIdentifier
```

```shell
--show partition:
show partitions hudi_cow_pt_tbl1;

--drop partition：
alter table hudi_cow_pt_tbl1 drop partition (dt='2021-12-09', hh='10');
```

### 1.3 代码操作

---

### 2、flink1.15

#### 2.1 集成

##### 2.1.1 在datasophon的环境变量中添加classpath变量

```shell
vim /etc/profile.d/datasophon-env.sh
export HADOOP_CLASSPATH=`hadoop classpath`
source /etc/profile.d/datasophon-env.sh
```

##### 2.1.2 添加flink应用后在自定义配置项新增配置

```shell
jobmanager.memory.process.size=1024mb
taskmanager.memory.process.size=1024mb
```

##### 2.1.3 集成hudi：

**先在 $**`<span class="ne-text">HUDI_HOME</span>` 目录下执行命令

```shell
mvn clean install -DskipTests
```

**进入 packaging/hudi-flink-bundle 目录**

```shell
#注意2: 使用-Pflink-bundle-shade-hive x，需要修改profile中hive的版本为集群对应版本（只需修改profile里的hive版本）。修改位置为packaging/hudi-flink-bundle/pom.xml最下面的对应profile段，找到后修改profile中的hive版本为对应版本即可。
mvn install -DskipTests -Drat.skip=true -Pflink-bundle-shade-hive3 -Dflink1.15
```

**将编译好的jar包 ****hudi-flink1.15-bundle-0.13.0.jar** 放入flink的lib目录中

**/opt/datasophon/flink/lib**

#### 2.2 sql-client方式使用

```shell
cd /opt/datasophon/flink
./bin/yarn-session.sh -d
./bin/sql-client.sh embedded -s yarn-session

-- 设置页面查询显示方式
set sql-client.execution.result-mode=tableau;
```

##### 2.2.1 插入数据

```shell
-- 创建hudi表
CREATE TABLE t1(
  uuid VARCHAR(20) PRIMARY KEY NOT ENFORCED,
  name VARCHAR(10),
  age INT,
  ts TIMESTAMP(3),
  `partition` VARCHAR(20)
)
PARTITIONED BY (`partition`)
WITH (
  'connector' = 'hudi',
  'path' = 'hdfs://hadoop1:8020/tmp/hudi_flink/t1',
  'table.type' = 'MERGE_ON_READ' –- 默认是COW
);
或如下写法
CREATE TABLE t1(
  uuid VARCHAR(20),
  name VARCHAR(10),
  age INT,
  ts TIMESTAMP(3),
  `partition` VARCHAR(20),
  PRIMARY KEY(uuid) NOT ENFORCED
)
PARTITIONED BY (`partition`)
WITH (
  'connector' = 'hudi',
  'path' = 'hdfs://hadoop1:8020/tmp/hudi_flink/t1',
  'table.type' = 'MERGE_ON_READ'
);


-- 插入数据
INSERT INTO t1 VALUES
  ('id1','Danny',23,TIMESTAMP '1970-01-01 00:00:01','par1'),
  ('id2','Stephen',33,TIMESTAMP '1970-01-01 00:00:02','par1'),
  ('id3','Julian',53,TIMESTAMP '1970-01-01 00:00:03','par2'),
  ('id4','Fabian',31,TIMESTAMP '1970-01-01 00:00:04','par2'),
  ('id5','Sophia',18,TIMESTAMP '1970-01-01 00:00:05','par3'),
  ('id6','Emma',20,TIMESTAMP '1970-01-01 00:00:06','par3'),
  ('id7','Bob',44,TIMESTAMP '1970-01-01 00:00:07','par4'),
  ('id8','Han',56,TIMESTAMP '1970-01-01 00:00:08','par4');
```

##### 2.2.2 查询

```shell
select * from t1;
```

##### 2.2.3 更新

```shell
insert into t1 values
  ('id1','Danny',27,TIMESTAMP '1970-01-01 00:00:01','par1');
```

**注意，保存模式现在是Append。通常，除非是第一次创建表，否则请始终使用追加模式。现在再次查询数据将显示更新的记录。每个写操作都会生成一个用时间戳表示的新提交。查找前一次提交中相同的_hoodie_record_keys在_hoodie_commit_time、age字段中的变化。**

##### 2.2.4 流式插入

**创建测试表：**

```shell
CREATE TABLE sourceT (
  uuid varchar(20),
  name varchar(10),
  age int,
  ts timestamp(3),
  `partition` varchar(20)
) WITH (
  'connector' = 'datagen',
  'rows-per-second' = '1'
);

create table t2(
  uuid varchar(20),
  name varchar(10),
  age int,
  ts timestamp(3),
  `partition` varchar(20)
)
with (
  'connector' = 'hudi',
  'path' = '/tmp/hudi_flink/t2',
  'table.type' = 'MERGE_ON_READ'
);
```

**执行插入：**

```shell
insert into t2 select * from sourceT;
```

**查询：**

```shell
set sql-client.execution.result-mode=tableau;
select * from t2 limit 10;
```

---

### 3、集成hive3.1.0元数据

#### 3.1 将hudi-hadoop-mr-bundle-0.13.0.jar 和 hudi-hive-sync-bundle-0.13.0.jar 上传到/opt/datasophon/hive/lib路径下

```shell
chmod 777 hudi-hadoop-mr-bundle-0.13.0.jar
chmod 777 hudi-hive-sync-bundle-0.13.0.jar
chown hive:hadoop hudi-hadoop-mr-bundle-0.13.0.jar
chown hive:hadoop hudi-hive-sync-bundle-0.13.0.jar
```

**分发到其它机器后重启hive**

#### 3.2 重要：flink1.15需要替换jar包

**Flink 1.15.4配合Hudi 0.13.1发现表数据可以成功插入但是没有同步到hive表。**

```shell
java.lang.NoClassDefFoundError: org/apache/calcite/plan/RelOptRule
```

**复制$FLINK_HOME/opt/flink-table-planner_2.12-1.15.4.jar到$FLINK_HOME/lib，然后删除或移走$FLINK_HOME/lib/flink-table-planner-loader-1.15.4.jar。再重新启动Yarn session和SQl client**

#### 3.3测试

**flink创建表：**

```shell
cd /opt/datasophon/flink
./bin/yarn-session.sh -d
./bin/sql-client.sh embedded -s yarn-session

-- 设置页面查询显示方式
set sql-client.execution.result-mode=tableau;

CREATE TABLE t1(
  id int,
  num int,
  ts int,
  primary key (id) not enforced
)
PARTITIONED BY (num)
with(
  'connector'='hudi',
  'path' = 'hdfs://hadoop1:8020/tmp/hudi_flink/t1',
  'table.type' = 'COPY_ON_WRITE', 
  'hive_sync.enable' = 'true', 
  'hive_sync.table' = 'h1', 
  'hive_sync.db' = 'default', 
  'hive_sync.mode' = 'hms',
  'hive_sync.metastore.uris' = 'thrift://hadoop1:9083',
  'hive_sync.conf.dir'='/opt/datasophon/hive/conf'
);

insert into t1 values(1,1,1);
```

**hive beeline查看表**

```shell
bin/beeline -u jdbc:hive2://hadoop1:10000 -n hive
show tables;
select * from t1;
```

**查看yarn运行日志**

```shell
yarn logs -applicationId application_1693828943692_0008 -containerId container_e01_1693828943692_0008_01_000002
```

---

### 4、flink使用hive catalog

**拷贝 **hadoop-mapreduce-client-core-3.1.3.jar 和 flink-sql-connector-hive-3.1.2_2.12-1.15.4.jar 到flink的lib中

```shell
CREATE CATALOG hive_catalog
  WITH (
    'type' = 'hive',
    'default-database' = 'default',
    'hive-conf-dir' = '/opt/datasophon/hive/conf',
    'hadoop-conf-dir'='/opt/datasophon/hadoop-3.3.3/etc/hadoop'
  );

use catalog hive_catalog;

-- hive-connector内置了hive module，提供了hive自带的系统函数
load module hive with ('hive-version'='3.1.2');
show modules;
show functions;

-- 可以调用hive的split函数
select split('a,b', ',');
```
