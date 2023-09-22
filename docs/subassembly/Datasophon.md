---
id: Datasophon
sidebar_position: 2
title: Datasophon
tags:
  - Datasophon
---
## 一、搭建datasophon

### 1、关闭防火墙

```java
systemctl stop firewalld
systemctl disable firewalld.service
```

### 2、配置主机host

```java
vim /etc/hosts

192.168.1.54 hadoop1
192.168.1.55 hadoop2
192.168.1.56 hadoop3
```

### 3、配置免密

```java
ssh-keygen -t rsa
# 三次回车
# 拷贝公钥到目标机器
ssh-copy-id hadoop2
ssh-copy-id hadoop3
```

### 4、其他环境

**Jdk环境需安装。建议mysql版本为5.7.X，并关闭ssl。**

### 5、mysql建库

```java
CREATE DATABASE IF NOT EXISTS datasophon DEFAULT CHARACTER SET utf8;
grant all privileges on *.* to datasophon@"%" identified by 'datasophon' with grant option;
GRANT ALL PRIVILEGES ON *.* TO 'datasophon'@'%';
FLUSH PRIVILEGES;
```

### 6、建表

### 7、下载DDP部署包

**链接：**[https://pan.baidu.com/s/1AA8uUpiV8ejyYavjg2uTAw?pwd=hnn0](https://pan.baidu.com/s/1AA8uUpiV8ejyYavjg2uTAw?pwd=hnn0) 提取码：hnn0

### 8、在/opt/datasophon目录下创建目录

```java
mkdir -p /opt/datasophon/DDP/packages
```

**将对应版本的部署包放到这个目录下**

![](img/Datasophon/1.png)

### 9、部署DataSophon

**安装目录下解压**[datasophon-manager-{version}.tar.gz](https://github.com/datasophon/datasophon/releases)，解压后可以看到如下安装目录：

![](img/Datasophon/2.png)

**修改 conf 目录下的application.yml 配置文件中数据库链接配置：**

```java
spring:
  datasource:
    type: com.alibaba.druid.pool.DruidDataSource
    url: jdbc:mysql:ddp1:3306/datasophon?useUnicode=true&characterEncoding=utf-8&serverTimezone=Asia/Shanghai
    username: root
    password: ddp1
    driver-class-name: com.mysql.jdbc.Driver
```

### 10、启动

```java
sh bin/datasophon-api.sh start api
```

```java
sh bin/datasophon-api.sh stop api
```

```java
sh bin/datasophon-api.sh restart api
```

### 11、访问页面

**访问前端页面地址,接口ip(自行修改) **

[http://192.168.xx.xx:8081/ddh，默认用户名和密码为admin/admin123](http://192.168.xx.xx:8081/ddh%EF%BC%8C%E9%BB%98%E8%AE%A4%E7%94%A8%E6%88%B7%E5%90%8D%E5%92%8C%E5%AF%86%E7%A0%81%E4%B8%BAadmin/admin123)

## 二、组件搭建

### 1、Ranger

**Ranger为某个用户配置策略需要Linux服务器上有对应的用户**

#### 1.1 集成hive

**在页面上开启hive集成后，需要重启Hive**

**集成hive后，hive目录的变化：**

**conf目录对比：**

![](img/Datasophon/3.png)

![](img/Datasophon/4.png)

**lib目录新增ranger jar包：**

![](img/Datasophon/5.png)

**/etc/ranger目录新增对应策略配置文件夹 ${policy server name}**

**去除hive插件：**

**在页面上选择去除hive插件，如果取消不了，可以去hiveserver2服务器手动取消**

```shell
cd /opt/datasophon/hive/ranger-hive-plugin
./disable-hive-plugin.sh
```

**取消后可能hiveserver2服务重启报错**

```shell
server.HiveServer2: Error starting priviledge synchonizer:
java.lang.NullPointerException: null
```

**各hiveserver2节点执行下面命令后重启hive**

```shell
cd /opt/datasophon/hive/conf
rm -rf hiveserver2-site.xml
```
