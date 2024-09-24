---
id: Nebula Graph
sidebar_position: 100
title: Nebula Graph
tags:
  - Nebula Graph
---
## 介绍
NebulaGraph 是一款开源的、分布式的、易扩展的原生图数据库，能够承载包含数千亿个点和数万亿条边的超大规模数据集，并且提供毫秒级查询。
![](img/Nebula/img1.png)
### 简介

##### 1.什么是图数据库
##### 图数据库是专门存储庞大的图形网络并从中检索信息的数据库。它可以将图中的数据高效存储为点（Vertex）和边（Edge），还可以将属性（Property）附加到点和边上。
##### 图数据库适合存储大多数从现实抽象出的数据类型。世界上几乎所有领域的事物都有内在联系，像关系型数据库这样的建模系统会提取实体之间的关系，并将关系单独存储到表和列中，而实体的类型和属性存储在其他列甚至其他表中，这使得数据管理费时费力。
##### NebulaGraph 作为一个典型的图数据库，可以将丰富的关系通过边及其类型和属性自然地呈现。
![](img/Nebula/img2.png)
##### 2.NebulaGraph 的优势
##### 开源
NebulaGraph 是在 Apache 2.0 条款下开发的。越来越多的人，如数据库开发人员、数据科学家、安全专家、算法工程师，都参与到 NebulaGraph 的设计和开发中来，欢迎访问 NebulaGraph GitHub 主页参与开源项目。

##### 高性能
基于图数据库的特性使用 C++ 编写的 NebulaGraph，可以提供毫秒级查询。众多数据库中，NebulaGraph 在图数据服务领域展现了卓越的性能，数据规模越大，NebulaGraph 优势就越大。详情请参见 NebulaGraph benchmarking 页面。

##### 易扩展
NebulaGraph 采用 shared-nothing 架构，支持在不停止数据库服务的情况下扩缩容。

##### 易开发
NebulaGraph 提供 Java、Python、C++ 和 Go 等流行编程语言的客户端，更多客户端仍在开发中。详情请参见 NebulaGraph clients。

##### 高可靠访问控制
NebulaGraph 支持严格的角色访问控制和 LDAP（Lightweight Directory Access Protocol）等外部认证服务，能够有效提高数据安全性。详情请参见验证和授权。

##### 生态多样化
NebulaGraph 开放了越来越多的原生工具，例如 NebulaGraph Studio、NebulaGraph Console、NebulaGraph Exchange 等，更多工具可以查看生态工具概览。

此外，NebulaGraph 还具备与 Spark、Flink、HBase 等产品整合的能力，在这个充满挑战与机遇的时代，大大增强了自身的竞争力。

##### 兼容 openCypher 查询语言
NebulaGraph 查询语言，简称为 nGQL，是一种声明性的、部分兼容 openCypher 的文本查询语言，易于理解和使用。详细语法请参见 nGQL 指南。

##### 面向未来硬件，读写平衡
闪存型设备有着极高的性能，并且价格快速下降，NebulaGraph 是一个面向 SSD 设计的产品，相比于基于 HDD + 大内存的产品，更适合面向未来的硬件趋势，也更容易做到读写平衡。

##### 灵活数据建模
用户可以轻松地在 NebulaGraph 中建立数据模型，不必将数据强制转换为关系表。而且可以自由增加、更新和删除属性。详情请参见数据模型。

##### 广受欢迎
腾讯、美团、京东、快手、360 等科技巨头都在使用 NebulaGraph 。详情请参见 NebulaGraph 官网。

##### 适用场景
NebulaGraph 可用于各种基于图的业务场景。为节约转换各类数据到关系型数据库的时间，以及避免复杂查询，建议使用 NebulaGraph 。

##### 欺诈检测
金融机构必须仔细研究大量的交易信息，才能检测出潜在的金融欺诈行为，并了解某个欺诈行为和设备的内在关联。这种场景可以通过图来建模，然后借助 NebulaGraph，可以很容易地检测出诈骗团伙或其他复杂诈骗行为。

##### 实时推荐
NebulaGraph 能够及时处理访问者产生的实时信息，并且精准推送文章、视频、产品和服务。

##### 知识图谱
自然语言可以转化为知识图谱，存储在 NebulaGraph 中。用自然语言组织的问题可以通过智能问答系统中的语义解析器进行解析并重新组织，然后从知识图谱中检索出问题的可能答案，提供给提问人。

##### 社交网络
人际关系信息是典型的图数据，NebulaGraph 可以轻松处理数十亿人和数万亿人际关系的社交网络信息，并在海量并发的情况下，提供快速的好友推荐和工作岗位查询。

## 数据模型
本文介绍 NebulaGraph 的数据模型。数据模型是一种组织数据并说明它们如何相互关联的模型。

### 数据模型
NebulaGraph 数据模型使用 6 种基本的数据模型：

#### 图空间（Space）

图空间用于隔离不同团队或者项目的数据。不同图空间的数据是相互隔离的，可以指定不同的存储副本数、权限、分片等。

#### 点（Vertex）

点用来保存实体对象，特点如下：

点是用点标识符（VID）标识的。VID在同一图空间中唯一。VID 是一个 int64，或者 fixed_string(N)。
点可以有 0 到多个 Tag。
Compatibility

NebulaGraph 2.x 及以下版本中的点必须包含至少一个 Tag。

#### 边（Edge）

边是用来连接点的，表示两个点之间的关系或行为，特点如下：

两点之间可以有多条边。
边是有方向的，不存在无向边。
四元组 <起点 VID、Edge type、边排序值 (rank)、终点 VID> 用于唯一标识一条边。边没有 EID。
一条边有且仅有一个 Edge type。
一条边有且仅有一个 Rank，类型为 int64，默认值为 0。
关于

Rank 可以用来区分 Edge type、起始点、目的点都相同的边。该值完全由用户自己指定。
读取时必须自行取得全部的 Rank 值后排序过滤和拼接。
不支持诸如next(), pre(), head(), tail(), max(), min(), lessThan(), moreThan()等函数功能，也不能通过创建索引加速访问或者条件过滤。

#### 标签（Tag）

Tag 由一组事先预定义的属性构成。

#### 边类型（Edge type）

Edge type 由一组事先预定义的属性构成。

#### 属性（Property）

属性是指以键值对（Key-value pair）形式表示的信息。


Tag 和 Edge type 的作用，类似于关系型数据库中“点表”和“边表”的表结构。

#### 有向属性图
NebulaGraph 使用有向属性图模型，指点和边构成的图，这些边是有方向的，点和边都可以有属性。

下表为篮球运动员数据集的结构示例，包括两种类型的点（player、team）和两种类型的边（serve、follow）。

###### 类型	名称	属性名（数据类型）	说明
###### Tag	player	name (string)
###### age（int）	表示球员。
###### 属性name表示姓名，age表示年龄。
###### Tag	team	name (string)	表示球队。
###### 属性name表示球队名。
###### Edge type	serve	start_year (int)
###### end_year (int)	表示球员效力球队的行为。该行为将球员和球队联系起来，方向是从球员到球队。
###### 属性start_year表示效力的起始年份，end_year表示效力的结束年份。
###### Edge type	follow	degree (int)	表示推特上球员关注另一个球员的行为。该行为将两个球员联系起来，方向是从一个球员到另一个球员。
###### 属性degree表示喜爱程度。


#### NebulaGraph 中没有无向边，只支持有向边。

#### 由于 NebulaGraph 3.8.0 的数据模型中，允许存在"悬挂边"，因此在增删时，用户需自行保证“一条边所对应的起点和终点”的存在性。详见 INSERT VERTEX、DELETE VERTEX、INSERT EDGE、DELETE EDGE。

#### 不支持 openCypher 中的 MERGE 语句。

## 路径
图论中一个非常重要的概念是路径，路径是指一个有限或无限的边序列，这些边连接着一系列的点。

路径的类型分为三种：walk、trail、path。关于路径的详细说明，请参见维基百科。

本文以下图为例进行简单介绍。
![](img/Nebula/img3.png)
### walk
walk类型的路径由有限或无限的边序列构成。遍历时点和边可以重复。

查看示例图，由于 C、D、E 构成了一个环，因此该图包含无限个路径，例如A->B->C->D->E、A->B->C->D->E->C、A->B->C->D->E->C->D。

GO语句采用的是walk类型路径。

### trail
trail类型的路径由有限的边序列构成。遍历时只有点可以重复，边不可以重复。柯尼斯堡七桥问题的路径类型就是trail。

查看示例图，由于边不可以重复，所以该图包含有限个路径，最长路径由 5 条边组成：A->B->C->D->E->C。


MATCH、FIND PATH和GET SUBGRAPH语句采用的是trail类型路径。

在 trail 类型中，还有cycle和circuit两种特殊的路径类型，以下图为例对这两种特殊的路径类型进行介绍。

![](img/Nebula/img4.png)
· cycle

cycle 是封闭的 trail 类型的路径，遍历时边不可以重复，起点和终点重复，并且没有其他点重复。在此示例图中，最长路径由三条边组成：A->B->C->A或C->D->E->C.

· circuit

circuit 也是封闭的 trail 类型的路径，遍历时边不可以重复，除起点和终点重复外，可能存在其他点重复。在此示例图中，最长路径为：A->B->C->D->E->C->A。

### path
path类型的路径由有限的边序列构成。遍历时点和边都不可以重复。

查看示例图，由于点和边都不可以重复，所以该图包含有限个路径，最长路径由 4 条边组成：A->B->C->D->E。

## 点 VID
在一个图空间中，一个点由点的 ID 唯一标识，即 VID 或 Vertex ID。
### VID 的特点

VID 数据类型只可以为定长字符串FIXED_STRING(<N>)或INT64。一个图空间只能选用其中一种 VID 类型。
VID 在一个图空间中必须唯一，其作用类似于关系型数据库中的主键（索引+唯一约束）。但不同图空间中的 VID 是完全独立无关的。
点 VID 的生成方式必须由用户自行指定，系统不提供自增 ID 或者 UUID。
VID 相同的点，会被认为是同一个点。例如：

VID 相当于一个实体的唯一标号，例如一个人的身份证号。Tag 相当于实体所拥有的类型，例如"滴滴司机"和"老板"。不同的 Tag 又相应定义了两组不同的属性，例如"驾照号、驾龄、接单量、接单小号"和"工号、薪水、债务额度、商务电话"。
同时操作相同 VID 并且相同 Tag 的两条INSERT语句（均无IF NOT EXISTS参数），晚写入的INSERT会覆盖先写入的。
同时操作包含相同 VID 但是两个不同TAG A和TAG B的两条INSERT语句，对TAG A的操作不会影响TAG B。
VID 通常会被（LSM-tree 方式）索引并缓存在内存中，因此直接访问 VID 的性能最高。

### VID 使用建议
NebulaGraph 1.x 只支持 VID 类型为INT64，从 2.x 开始支持INT64和FIXED_STRING(<N>)。在CREATE SPACE中通过参数vid_type可以指定 VID 类型。
可以使用id()函数，指定或引用该点的 VID。
可以使用LOOKUP或者MATCH语句，来通过属性索引查找对应的 VID。
性能上，直接通过 VID 找到点的语句性能最高，例如DELETE xxx WHERE id(xxx) == "player100"，或者GO FROM "player100"等语句。通过属性先查找 VID，再进行图操作的性能会变差，例如LOOKUP | GO FROM $-.ids等语句，相比前者多了一次内存或硬盘的随机读（LOOKUP）以及一次序列化（|）。
### VID 生成建议
VID 的生成工作完全交给应用端，有一些通用的建议：

（最优）通过有唯一性的主键或者属性来直接作为 VID；属性访问依赖于 VID;
通过有唯一性的属性组合来生成 VID，属性访问依赖于属性索引。
通过 snowflake 等算法生成 VID，属性访问依赖于属性索引。
如果个别记录的主键特别长，但绝大多数记录的主键都很短的情况，不要将FIXED_STRING(<N>)的N设置成超大，这会浪费大量内存和硬盘，也会降低性能。此时可通过 BASE64，MD5，hash 编码加拼接的方式来生成。
如果用 hash 方式生成 int64 VID：在有 10 亿个点的情况下，发生 hash 冲突的概率大约是 1/10。边的数量与碰撞的概率无关。
定义和修改 VID 与其数据类型
VID 的数据类型必须在创建图空间时定义，且一旦定义无法修改。

VID 必须在插入点时设置，且一旦设置无法修改。

### "查询起始点"(start vid) 与全局扫描
绝大多数情况下，NebulaGraph 的查询语句（MATCH、GO、LOOKUP）的执行计划，必须要通过一定方式找到查询起始点的 VID（start vid）。

### 定位 start vid 只有两种方式：

例如 GO FROM "player100" OVER 是在语句中显式的指明 start vid 是 "player100"；

例如 LOOKUP ON player WHERE player.name == "Tony Parker" 或者 MATCH (v:player {name:"Tony Parker"})，是通过属性 player.name 的索引来定位到 start vid；

## NebulaGraph 架构总览

NebulaGraph 由三种服务构成：Graph 服务、Meta 服务和 Storage 服务，是一种存储与计算分离的架构。

每个服务都有可执行的二进制文件和对应进程，用户可以使用这些二进制文件在一个或多个计算机上部署 NebulaGraph 集群。

下图展示了 NebulaGraph 集群的经典架构。
![](img/Nebula/img5.png)

NebulaGraph  architecture

### Meta 服务
在 NebulaGraph 架构中，Meta 服务是由 nebula-metad 进程提供的，负责数据管理，例如 Schema 操作、集群管理和用户权限管理等。

Meta 服务的详细说明，请参见 Meta 服务。

### Graph 服务和 Storage 服务
NebulaGraph 采用计算存储分离架构。Graph 服务负责处理计算请求，Storage 服务负责存储数据。它们由不同的进程提供，Graph 服务是由 nebula-graphd 进程提供，Storage 服务是由 nebula-storaged 进程提供。计算存储分离架构的优势如下：

#### 易扩展
分布式架构保证了 Graph 服务和 Storage 服务的灵活性，方便扩容和缩容。

#### 高可用
如果提供 Graph 服务的服务器有一部分出现故障，其余服务器可以继续为客户端提供服务，而且 Storage 服务存储的数据不会丢失。服务恢复速度较快，甚至能做到用户无感知。

#### 节约成本
计算存储分离架构能够提高资源利用率，而且可根据业务需求灵活控制成本。

#### 更多可能性
基于分离架构的特性，Graph 服务将可以在更多类型的存储引擎上单独运行，Storage 服务也可以为多种目的计算引擎提供服务。

Graph 服务和 Storage 服务的详细说明，请参见 Graph 服务和 Storage 服务。

