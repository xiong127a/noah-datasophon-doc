---
id: Ranger
sidebar_position: 2
title: Ranger
tags:
  - Ranger
---
## 一、介绍

### 1、简介

**Apache Ranger提供集中式的权限管理框架，可以对Hadoop生态中的HDFS、Hive和YARN等组件进行细粒度的权限访问控制，并且提供了Web UI方便管理员操作。**

**Apache Ranger 的愿景是为整个 Apache Hadoop 生态系统提供全面的安全性。随着 Apache YARN 的出现，Hadoop 平台现在可以支持真正的数据湖架构。企业可以在多租户环境中运行多个工作负载。Hadoop 中的数据安全性需要不断发展以支持数据访问的多种用例，同时还提供用于安全策略集中管理和用户访问监控的框架**

### 2、背景

### 3、优势特性

1. **开箱即用地支持十几种流行的服务，如 Apache Hive、Apache HBase、Apache Kafka、Apache Solr、Elasticsearch、Apache NiFi 和 Presto。**
2. **商业供应商支持 Amazon EMR、AWS S3、ADLS-Gen2、GCS、Snowflake、Google BigQuery、Trino、Dremio、Starburst、Apache Impala、Postgres、MS-SQL 和 Amazon Redshift 等服务。**
3. **访问授权、行过滤器、数据屏蔽策略。**
4. **基于资源、基于分类的策略、基于角色、基于属性的策略。**
5. **委派管理、策略中的拒绝和例外、自定义条件。**
6. **跨多个服务集中访问企业资源的审计日志，交互式用户界面查看访问审计日志。**
7. **直观的策略管理界面。**
8. **Java，Python，REST API，用于策略管理的编程集成。**
9. **开放框架，使企业能够将 Apache Ranger 授权扩展到自己的应用程序和服务**

## 二、核心概念

### 1、核心架构

**Ranger主要由三个组件组成：**

* **Ranger Admin**
  
  * **您可以创建和更新安全访问策略，这些策略被存储在数据库中。各个组件的Plugin定期对这些策略进行轮询。**
* **Ranger Plugins**
  
  * **Plugin嵌入在各个集群组件的进程里，是一个轻量级的Java程序。例如，Ranger对Hive的组件，就被嵌入在Hiveserver2里。这些Plugin从Ranger Admin服务端拉取策略，并把它们存储在本地文件中。当接收到来自组件的用户请求时，对应组件的Plugin会拦截该请求，并根据安全策略对其进行评估。**
* **Ranger UserSync**
  
  * **Ranger提供了一个用户同步工具。您可以从Unix或者LDAP中拉取用户和用户组的信息。这些用户和用户组的信息被存储在Ranger Admin的数据库中，可以在定义策略时使用。**

### **2、资源和权限**

**资源是 Apache Ranger 策略模型中的基本元素。Apache Ranger 使策略能够 授权访问资源。在此上下文中，资源是需要授权其访问权限的任何内容， 如文件/路径、数据库、表、列、主题;但也可以是服务——如 Apache Knox 拓扑。 Apache Ranger 策略模型以声明性方式捕获服务资源的详细信息 - 例如 层次结构、区分大小写、支持行过滤器/数据掩码等**

**资源类型因服务/应用程序而异，如下表所示：**

| **Service**   | **Resources**                                 |
| --------------------- | ----------------------------------------------------- |
| **Apache Hive**     | **databases, tables, columns, udfs**                |
| **Apache Kafka**    | **topics**                                          |
| **Apache Solr**     | **collections**                                     |
| **AWS S3**          | **buckets, objects**                                |
| **ADLS-Gen2**       | **storage-accounts, containers, objects**           |
| **Azure PowerBI**   | **workspaces**                                      |
| **Google BigQuery** | **projects, datasets, tables, columns**             |
| **Snowflake**       | **databases, schemas, tables, columns, warehouses** |
| **Trino**           | **catalogs, schemas, tables, columns, procedures**  |
| **...**             |                                                     |

**权限是 Apache Ranger 策略模型中的另一个基本元素。权限是一种操作 对资源执行，例如读取文件、创建目录、查询表或发布消息 到一个主题。Apache Ranger 策略模型以声明性方式捕获服务权限的详细信息 – 详细信息，例如哪些权限适用于特定资源类型、隐含权限等。**

**与资源一样，权限列表因服务/应用程序而异，如下表所示：**

| **Service**   | **Permissions**                                                 |
| --------------------- | ----------------------------------------------------------------------- |
| **Apache Hive**     | **create, alter, drop, select, insert, ..**                           |
| **Apache Kafka**    | **publish, consume, create, delete, describe, configure, ..**         |
| **Apache Solr**     | **query, update, others, Solr admin**                                 |
| **AWS S3**          | **read, write, delete, ..**                                           |
| **ADLS-Gen2**       | **read, write, delete, ..**                                           |
| **Azure PowerBI**   | **contributor, member, admin, none**                                  |
| **Google BigQuery** | **project-list, dataset-create, table-create, table-list, query, ..** |
| **Snowflake**       | **CreateSchema, CreateTable, Select, Insert, Update, ..**             |
| **Trino**           | **create, alter, drop, select, insert, ..**                           |
| **...**             |                                                                       |

### **3、用户、组、角色**

**Apache Ranger 允许设置授权策略，以允许/拒绝对用户、组和 角色。用户和组通常从企业目录（如 AD/LDAP）获取。Apache Ranger 用户同步模块处理从 LDAP/AD/OS 等来源引入用户和组的详细信息，并跟上进度 随着源的变化 - 例如添加用户和组，从组中添加/删除用户。**

**Apache Ranger用户同步也支持检索用户和组的属性。这样的属性，比如 部门/位置/站点 ID，可在授权策略中用于允许/拒绝对资源的访问，并设置 限制用户访问相关数据子集的行筛选器。本文档稍后将对此进行详细介绍。**

**除了用户和组之外，Apache Ranger 还支持在授权策略中使用的角色。角色 Apache Ranger 是一组用户、组和其他角色。可以使用 Apache Ranger UI 和 授权用户的 REST API。基于角色的授权在企业中应用广泛，并支持 Apache Ranger中的角色使得在Apache Ranger中使用完善的企业安全实践成为可能 授权策略。**

### **4、管理员**委派

**Apache Ranger通过支持委派管理员实现授权策略管理的分散化 特征。可以通过Apache Ranger策略授予一组用户，组和角色权限（还有什么！ 管理资源和权限子集的授权策略。例如，可以向组中的用户授予管理以下内容的授权策略的权限 名为 的雪花数据库和 下的 AWS S3 对象。 这提供了一种可扩展的方法来管理大型部署中的授权。finance-adminfinances3://mybucket/dept/finance**

### **5、安全区域（租户隔离）**

**Apache Ranger 支持安全区域，以便在管理员来自的组织内启用多租户 不同的业务线可以管理自己的资源的安全策略。例如，数据 属于销售团队的可以由销售团队的管理员管理，同样是营销的数据， 销售、运营团队可由各自的管理员管理。**

**此外，安全区域可用于根据用途隔离资源。例如，对于数据来说，这是很常见的 Lake 对测试数据、未处理/原始数据、半处理数据具有不同的区域和授权策略 数据和生产数据。Apache Ranger可以更轻松地管理此类部署中的安全策略 使用安全区域，例如：**

* **测试区**
* **登陆区域**
* **暂存区**
* **生产区**

**安全区域可以包含来自多个服务/应用程序的资源，例如 AWS S3、ADLS-Gen2、GCS、 Snowflake， Amazon Redshift， Postgres， Apache Hadoop， Apache Hive， Apache HBase， Apache Kafka.这使得它 一组管理员更容易跨多个服务设置一致的授权策略 为每个安全区域指定。**

**注：安全区由一个或多个服务组件的资源设置组成。 安全区相关的例子如下:**

**区域: 财务**

**服务: prod_hadoop; path=/finance/***, /taxes/*

**服务: prod_hive; database=finance**

**服务: prod_kafka; topic=FIN_***

**服务: test_hadoop; path=/finance/***, /taxes/*

**区域: 销售**

**服务: prod_hadoop; path=/sales/***

**服务: prod_hive; database=sales**

**服务: prod_kafka; topic=SALES_***

**从上面可以看到，资源可以使用通配符指定 - 比如 FIN_*，SALES_*。**

**一个资源不能映射对应多个安全区，Ranger 不允许创建的安全区指定的资源匹配到另一个安全区的资源。**

**例如，尝试修改如上财务安全区指定HDFS资源路径为/sales/finance/** * 是不允许的，因为这与销售安全区指定的HDFS 资源路径 - /sales/* **冲突。**

2. **用户和组的集合可以指定为每个安全区的管理员。这些用户可以为这个安全区的资源创建、修改、删除安全策略。**
3. **用户和组的集合可以被授权查看访问安全区资源的审计日志。其它未授权用户不允许查看该区域资源的访问审计日志。**

### **6、允许、拒绝、例外**

**除了可以授予资源访问权限的授权策略外，Apache Ranger 还启用策略 设置为：**

* **拒绝对资源上的用户/组/角色的访问**
* **从上述允许/拒绝的访问中排除一部分用户**
* **拒绝对策略中允许的资源以外的特定资源的所有访问**

**这样可以更轻松地设置策略来保护敏感资源。**

### **7、资源名称中的通配符、宏、变量**

**Apache Ranger 策略支持在资源名称中使用通配符、宏和变量。这使得它 可以对大量资源使用少量策略，如下所示：**

| **策略资源**                 | **描述**                         |
| ------------------------------------ | ---------------------------------------- |
| **test_***                         | **匹配名称以 test_开头的所有资源**     |
| **/home/****{USER}**         | **/home 下具有当前用户名称的路径**     |
| **/dept/****${{USER.dept}}** | **/dept 下具有当前用户部门名称的路径** |

### **8、安全策略有效期**

**Apache Ranger 使策略仅在特定时间表下有效。此功能可用于 创建需要在将来生效的策略，例如允许访问 仅在特定时间之后才能获得更广泛的受众。此功能还可用于允许临时访问 具有特定开始和结束时间的特定用户/组/角色。**

### **9、基于属性的访问控制**

**Apache Ranger 允许在 授权策略。ABAC 可以在不事先了解的情况下表达授权策略 特定资源，特定用户 – 这有助于避免在新资源或用户时需要新策略 介绍。**

**例如：**

* **允许每个用户使用**`<span class="ne-text"><span>{OWNER}</span></span>`宏访问属于他们自己的所有表：

| **resource**    | **database=***, table=* |
| ----------------- | --------------------------- |
| **users**       | **{OWNER}**         |
| **permissions** | **all**                   |

* **使用用户属性${{USER.dept}}允许用户访问他们在AWS S3中的部门数据：**

| **resource**    | **bucket=mycompany, object=/data/** ***${{USER.dept}}*** **/*** |
| ----------------- | ------------------------------------------------------------------------- |
| **users**       | **{USER}**                                                        |
| **permissions** | **read,write**                                                          |

* **很抱歉，您没有提供需要翻译的内容，请提供更多具体信息，以便我更好地为您服务。**

**通过使用标记属性 TAG.piiType，允许 mktg 组的用户访问电子邮件类型的 PII 数据。**

| **resource**    | **tag=PII**                          |
| ----------------- | -------------------------------------- |
| **groups**      | **mktg**                             |
| **condition**   | ***TAG.piiType == 'email'*** |
| **permissions** | **select**                           |

* **具有敏感分类的表只应由具有该敏感级别的特权的用户访问**

| **resource**    | **tag=SENSITIVE**                                             |
| ----------------- | --------------------------------------------------------------- |
| **groups**      | **public**                                                    |
| **condition**   | ***TAG.sensitiveLevel < USER.allowedSensitiveLevel*** |
| **permissions** | **select**                                                    |

### **10、基于资源的访问控制**

**Apache Ranger能够根据特定资源名称（如数据库，表，HDFS目录，Hive表）设置策略以授予或拒绝用户/组/角色权限。**

| **Service** | **Resource**  | **Permission** |
| ------------------- | --------------------- | ---------------------- |
| **Apache Hive**   | **database**        | **sales**            |
| **table**         | **order_data**      |                      |
| **column**        | **order_amount**    |                      |
| **Apache Kafka**  | **topic**           | **finance**          |
| **AWS S3**        | **bucket**          | **mycompany**        |
| **path**          | **/home/{USER}**    |                      |
| **ADLS-Gen2**     | **storage-account** | **mycompany**        |
| **container**     | **home**            |                      |
| **path**          | **/{USER}**         |                      |
| **...**           |                     |                      |

### **11、基于标签的访问控制**

**除了对资源的授权策略外，Apache Ranger 还支持在 与资源关联的分类（标记）。此功能使企业能够分离责任 设置访问控制的资源分类（PII、PCI、PHI、信用卡号等） 政策。由数据管理员团队和工具创建的分类，用于扫描敏感数据 信息，可用于驱动访问资源的授权。**

**针对分类本身（而不是直接针对资源）的授权策略将确保 在添加、删除和更新分类时，将自动应用适当的策略 资源。此外，单个基于标签的策略（例如在 PII 上）可用于授权访问资源 跨多个服务，如AWS S3，ADLS-Gen2，Snowflake，Databricks SQL，Apache Hive，Apache HBase，Apache 卡 夫 卡。这可以显著降低管理授权策略的复杂性。**

### 12、数据屏蔽（动态脱敏）

**Apache Ranger 数据屏蔽策略使企业能够允许访问适当屏蔽的敏感数据 取决于用户访问数据的上下文。一些用户将需要不屏蔽的数据， 而其他一些用户只能被允许看到部分或屏蔽或转换的值。授权时 策略可用于允许或拒绝对某些数据的访问，数据屏蔽策略可动态启用 在用户访问数据时屏蔽敏感数据，例如，确保：**

* **分析师只能访问生日的特定部分（年、月或日）**
* **只有国民身份证的最后 4 位数字可供客户服务代表使用**
* **分析师只能使用员工的工资范围（即不是工资）**

**除了支持资源的数据屏蔽策略，例如 Apache Hive/Snowflake/Databricks 中的列 SQL/Presto，Apache Ranger支持根据关联的分类（标签）设置数据屏蔽策略 与资源。这可以显著降低管理屏蔽策略的复杂性。另外 基于标记的屏蔽策略利用数据专员和扫描工具添加到资源的分类 敏感信息的数据。**

### **13、行筛选器（行权限）**

**Apache Ranger 行筛选器策略使企业能够仅允许用户访问数据子集，具体取决于 在用户访问数据的上下文中。当用户访问具有行筛选器的表时， 用户只能看到一部分行，具体取决于行筛选器策略中的筛选器设置。 例如，行过滤器可用于确保：**

* **居住在某个国家/地区的客户数据仅供有权访问该国家/地区数据的分析师使用**
* **商店经理只能访问与其工作的商店相关的数据**
* **分析师无权访问敏感记录**

### **14、访问审核日志**

**Apache Ranger 生成对受 Apache Ranger 授权保护的资源的访问的审核日志。阿帕奇 Ranger可以配置为将审计日志存储在多个目标中，包括Solr，HDFS，AWS S3，AWS CloudWatch， ADLS-Gen2， Elasticsearch.Apache Ranger 生成的审核日志包括以下详细信息，这些详细信息 可以帮助企业满足各种合规要求：**

* **访问的资源;执行的操作;是否允许访问**
* **访问时间、与资源关联的标签（PII、PCI、PHI 等）**
* **谁执行了访问，从中执行访问的 IP 地址**
* **允许或拒绝访问的 Apache Ranger 策略的 ID**

**Apache Ranger提供了一个交互式用户界面，用于查看存储在Solr，Elasticsearch或AWS中的审计日志 CloudWatch，具有搜索功能，可查找特定资源、特定用户、客户端的访问审计 IP 地址，在给定的时间范围内，特定的分类。Apache Ranger 审核日志可以存储在 ORC或JSON格式，然后可以加载到各种工具中进行分析。**

## 三、**局限性**

**Apache Ranger 对Hive 的数据权限支持较好，但是之外的组件则比较局限**

## 四、安装

### 1、编译（2.1.0）

#### 1.1、linux服务器编译

##### 1.1.1 安装git和gcc和maven

```shell
yum install git
yum install curl-devel expat-devel gettext-devel openssl-devel zlib-devel gcc perl-ExtUtils-MakeMaker
```

##### 1.1.2 下载tar包解压

```shell
tar -zxvf apache-ranger-2.1.0.tar.gz
```

##### 1.1.3 修改项目目录下pom.xml

**在repositories节点下添加：**

```shell
// An highlighted block
<repository>
    <id>cloudera</id>
    <url>https://repository.cloudera.com/artifactory/cloudera-repos</url>
</repository>
```

##### 1.1.4 添加npm和node的内网下载地址，要不下载太慢

```shell
// 修改security-admin/pom.xml，搜索nodeVersion,在nodeVersion所在的configuration节点下添加子节点nodeDownloadRoot和npmDownloadRoot
<configuration>
    <nodeVersion>v8.12.0</nodeVersion>                                       
    <npmVersion>6.4.1</npmVersion>
    <nodeDownloadRoot>https://npm.taobao.org/mirrors/node/</nodeDownloadRoot>
    <npmDownloadRoot>https://registry.npm.taobao.org/npm/-/</npmDownloadRoot>
</configuration>
```

##### 1.1.5 排除kylin模块

**kylin2.6.4依赖calcite-linq4j-1.16.0-kylin-r2**

**这个jar包在外部maven仓库是找不到的，导致build失败，参考：**

[https://issues.apache.org/jira/browse/RANGER-2994](https://issues.apache.org/jira/browse/RANGER-2994)

[https://issues.apache.org/jira/browse/RANGER-2999](https://issues.apache.org/jira/browse/RANGER-2999)

**因为是kylin本身的依赖问题，不是ranger的锅，这里谴责一下kylin然后对其选择性放弃**

**放弃方法：在根目录pom.xml将其所有的kylin相关的module注释掉**

##### 1.1.6 修改disto模块xml文件

**ranger-examples/distro/src/main/assembly/sampleapp.xml**

```shell
<?xml version="1.0" encoding="UTF-8"?>
<!--
  Licensed to the Apache Software Foundation (ASF) under one or more
  contributor license agreements.  See the NOTICE file distributed with
  this work for additional information regarding copyright ownership.
  The ASF licenses this file to You under the Apache License, Version 2.0
  (the "License"); you may not use this file except in compliance with
  the License.  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.
-->
<assembly>
    <id>sampleapp</id>
    <formats>
        <format>tar.gz</format>
    </formats>
    <baseDirectory>${project.name}-${project.version}-sampleapp</baseDirectory>
    <includeBaseDirectory>false</includeBaseDirectory>
    <moduleSets>
        <moduleSet>
            <useAllReactorProjects>true</useAllReactorProjects>
            <includes>
                <include>org.apache.ranger:sampleapp</include>
            </includes>
            <binaries>
                <outputDirectory>lib</outputDirectory>
                <includeDependencies>false</includeDependencies>
                <unpack>false</unpack>
                <directoryMode>755</directoryMode>
                <fileMode>644</fileMode>
            </binaries>
        </moduleSet>
    </moduleSets>

    <fileSets>
        <fileSet>
            <outputDirectory></outputDirectory>
            <directory>sampleapp/scripts</directory>
            <includes>
                <include>*.sh</include>
            </includes>
            <fileMode>755</fileMode>
        </fileSet>
        <fileSet>
            <outputDirectory>conf</outputDirectory>
            <directory>sampleapp/conf</directory>
            <fileMode>644</fileMode>
        </fileSet>
    </fileSets>
    <dependencySets>
        <dependencySet>
            <useProjectArtifact>true</useProjectArtifact>
            <outputDirectory>lib</outputDirectory>
            <scope>runtime</scope>
        </dependencySet>
    </dependencySets>
</assembly>
```

**ranger-examples/distro/src/main/assembly/plugin-sampleapp.xml**

```shell
<?xml version="1.0" encoding="UTF-8"?>
<!--
  Licensed to the Apache Software Foundation (ASF) under one or more
  contributor license agreements.  See the NOTICE file distributed with
  this work for additional information regarding copyright ownership.
  The ASF licenses this file to You under the Apache License, Version 2.0
  (the "License"); you may not use this file except in compliance with
  the License.  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.
-->
<assembly>
    <id>sampleapp-plugin</id>
    <formats>
        <format>tar.gz</format>
    </formats>
    <baseDirectory>${project.name}-${project.version}-ranger-sampleapp-plugin</baseDirectory>
    <includeBaseDirectory>false</includeBaseDirectory>
    <moduleSets>
        <moduleSet>
            <useAllReactorProjects>true</useAllReactorProjects>
            <includes>
                <include>org.apache.ranger:ranger-sampleapp-plugin</include>
            </includes>
            <binaries>
                <includeDependencies>false</includeDependencies>
                <outputDirectory>lib/ranger-sampleapp-plugin-impl</outputDirectory>
                <includes>
                    <include>org.apache.ranger:ranger-plugins-common</include>
                    <include>org.apache.ranger:ranger-plugins-audit</include>
                    <include>org.apache.httpcomponents:httpmime:jar:${httpcomponent.httpmime.version}</include>
                    <include>org.noggit:noggit:jar:${noggit.version}</include>
                    <include>org.apache.hadoop:hadoop-common:jar:${hadoop.version}</include>
                    <include>org.apache.hadoop:hadoop-auth:jar:${hadoop.version}</include>
                    <include>commons-collections:commons-collections</include>
                    <include>commons-configuration:commons-configuration:jar:${commons.configuration.version}</include>
                    <include>commons-logging:commons-logging:jar:${commons.logging.version}</include>
                    <include>commons-io:commons-io:jar:${commons.io.version}</include>
                    <include>commons-lang:commons-lang:jar:${commons.lang.version}</include>
                    <include>com.google.guava:guava:jar:${google.guava.version}</include>
                    <include>org.codehaus.jackson:jackson-jaxrs:jar:${codehaus.jackson.storm.version}</include>
                    <include>org.codehaus.jackson:jackson-core-asl:jar:${codehaus.jackson.storm.version}</include>
                    <include>org.codehaus.jackson:jackson-mapper-asl:jar:${codehaus.jackson.storm.version}</include>
                    <include>org.codehaus.jackson:jackson-xc:jar:${codehaus.jackson.storm.version}</include>
                    <include>org.slf4j:slf4j-api</include>
                    <include>log4j:log4j</include>
                    <include>com.sun.jersey:jersey-bundle</include>
                    <include>com.google.code.gson:gson</include>
                </includes>
                <unpack>false</unpack>
                <directoryMode>755</directoryMode>
                <fileMode>644</fileMode>
            </binaries>
        </moduleSet>
    </moduleSets>

    <fileSets>
        <fileSet>
            <outputDirectory>conf</outputDirectory>
            <directory>plugin-sampleapp/conf</directory>
            <fileMode>644</fileMode>
        </fileSet>
    </fileSets>
    <dependencySets>
        <dependencySet>
            <useProjectArtifact>true</useProjectArtifact>
            <outputDirectory>lib</outputDirectory>
            <scope>runtime</scope>
        </dependencySet>
    </dependencySets>
</assembly>
```

##### 1.1.7 编译

```shell
mvn clean compile package -DskipTests -DskipJSTests -Dpmd.skip=true
```

#### 2、本地idea编译

**在上面的修改基础上修改配置文件**

**apache-ranger-2.1.0\security-admin\src\main\webapp\package.json**

```shell
{
  "name": "security-admin",
  "version": "2.0.0",
  "scripts": {
    "r.js": "r.js"   -->修改为 r.js.cmd
  },
  "devDependencies": {
    "requirejs": "^2.3.6"
  },
  "main": "minify.build.js",
  "dependencies": {},
  "author": "",
  "license": "ISC",
  "description": ""
}
```

```shell
mvn clean compile package -DskipTests -DskipJSTests -Dpmd.skip=true
```

### 2、ranger-usersync安装

#### 2.1、解压

```shell
tar -zxvf ranger-2.1.0-usersync.tar.gz
```

#### 2.2、vim install.properties

```shell
#rangeradmin的url
POLICY_MGR_URL =http://hadoop3:6080
#同步间隔时间，单位(分钟)
SYNC_INTERVAL = 1
#运行此进程的linux用户
unix_user=root
unix_group=root
#rangerUserSync的用户密码，参考rangeradmin中install.properties的配置
rangerUsersync_password=admin123
#hadoop的配置文件目录
hadoop_conf=/opt/datasophon/hadoop-3.3.3/etc/hadoop
```

#### 2.3、使用root用户安装

```shell
./setup.sh
```

#### 2.4、修改配置文件

**vim conf/ranger-ugsync-site.xml**

```shell
<property>
		<name>ranger.usersync.enabled</name>
		<value>true</value>
	</property>
```

#### 2.5、启动

```shell
ranger-usersync start
```
