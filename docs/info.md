---
id: info
sidebar_position: 1
title: 说明
---

## **简介**


大数据平台组件介绍和使用说明

## 平台地址

大数据平台 ：[http://192.168.1.54:8081/ddh](http://192.168.1.54:8081/ddh)  admin/admin123

大数据平台知识库：[http://192.168.1.213/noah-ndp-doc/](http://192.168.1.213/noah-ndp-doc/)

## 服务器

| 192.168.1.54 | hadoop1 | root/Jd2019 | hadoop/Jd2019 |
| :------------- | :-------- | :------------ | :-------------- |
| 192.168.1.55 | hadoop2 | root/Jd2019 | hadoop/Jd2019 |
| 192.168.1.55 | hadoop3 | root/Jd2019 | hadoop/Jd2019 |

## hadoop

NameNode：[http://hadoop1:9870](http://hadoop1:9870)

ResourceManager：[http://hadoop2:8088](http://hadoop2:8088)

JobHistory：[http://hadoop1:19888/jobhistory](http://hadoop1:19888/jobhistory)

## spark、flink

服务器：192.168.1.54、192.168.1.55、192.168.1.56

flinkSql-yarn使用：

```
cd /opt/datasophon/flink
./bin/yarn-session.sh -d
./bin/sql-client.sh embedded -s yarn-session
```

spark客户端地址：

```
/opt/apps/spark/spark-3.2.2-bin-hadoop3.2
```

sparksql使用案例：

```
cd /opt/apps/spark/spark-3.2.2-bin-hadoop3.2
./bin/spark-sql
```

spark-sql使用hudi样例：

```
./bin/spark-sql \
  --conf 'spark.serializer=org.apache.spark.serializer.KryoSerializer' \
  --conf 'spark.sql.catalog.spark_catalog=org.apache.spark.sql.hudi.catalog.HoodieCatalog' \
  --conf 'spark.sql.extensions=org.apache.spark.sql.hudi.HoodieSparkSessionExtension'
```

## PrestoDB

服务器：192.168.1.54

客户端路径 ：

```
cd /opt/apps/presto
./presto --server localhost:7777
```

web监控：[http://192.168.1.54:7777/ui/](http://192.168.1.54:7777/ui/)

**JDBC链接** ：jdbc:presto://192.168.1.54:7777   用户名：presto  密码：空

查询示例：

```
select * from hive.default.hudi_mor_tbl_ro;
```

## hive

metastore: thrift://hadoop1:9083

**JDBC链接** ：jdbc:hive2://192.168.1.54:10000   用户名：hive  密码：空


## Ldap
192.168.1.56:389
root  :   cn=root,dc=test,dc=com
密码 ： 123456

## 发件箱配置
smtp.mxhichina.com:465
ndp-alert@norinaviation.com
ndp@2023
