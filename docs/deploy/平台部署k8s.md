---
id: 平台部署 on k8s
sidebar_position: 20
title: 平台部署 on k8s
tags:
  - 平台部署
---
on kubernetes


## 集群搭建流程
### 1、Yum

**各节点yum源检查，如果可以联网最好，离线机器需要有完整可用yum源**

**配置离线yum源流程**

**安装createrepo**

```shell
yum -y install createrepo
```

**创建文件夹**

```shell
mkdir -p /data/private-yum-library_temp
mkdir -p /data/private-yum-library
mkdir -p /data/private-yum-library/repo
mkdir -p /data/private-yum-library/epel
mkdir -p /data/private-yum-library/repo/centos/7/x86_64/BaseOS/
mkdir -p /data/private-yum-library/repo/centos/7/x86_64/Updates/
```

**将iso镜像文件放到data目录，然后挂载iso镜像目录**

```shell
mount -o loop /data/CentOS-7-x86_64-Everything-2009.iso /data/private-yum-library_temp
```

**拷贝挂载后的文件**

```shell
# rpm包拷贝到指定目录
cp -r /data/private-yum-library_temp/Packages/* /data/private-yum-library/repo/centos/7/x86_64/BaseOS/
cp -r /data/private-yum-library_temp/repodata/* /data/private-yum-library/repo/centos/7/x86_64/Updates/

# 创建rpm索引
createrepo /data/private-yum-library/repo/centos/7/x86_64/BaseOS/
createrepo /data/private-yum-library/repo/centos/7/x86_64/Updates/
```

### 2、初始化

**jdk版本检查，最好用高一点的版本，否则可能init模块会报错**
#### 2.1、datasophon-init

**部署datasophon-init模块，执行初始化操作**

**将datasophon-init放在/data目录下**

**解压安装包 tar -xzf packages.tar.gz -C /data/datasophon-init/**

**修改配置文件 init.properties init-host-info.properties**

**如果是麒麟v10，需要运行这个命令**

```shell
echo "" > /etc/motd
echo "" > /etc/issue
echo "" > /etc/issue.net
```

```shell
yum -y install glibc.aarch64
yum -y install libaio*
```

**执行初始化命令**

```shell
cd /data/datasophon-init/sbin    
bash init.sh initAll
```
### 3、应用包

**部署api安装包，修改配置文件common.properties datasophon.conf且dos2unix**

k8s模式不需要DDP包和worker

**mysql初始化数据库**

```sql
CREATE DATABASE IF NOT EXISTS datasophon DEFAULT CHARACTER SET utf8;
grant all privileges on *.* to datasophon@"%" identified by 'datasophon' with grant option;
GRANT ALL PRIVILEGES ON *.* TO 'datasophon'@'%';
FLUSH PRIVILEGES;
```

```sql
CREATE DATABASE IF NOT EXISTS datasophon DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'datasophon'@'%' IDENTIFIED BY 'datasophon';
GRANT ALL PRIVILEGES ON datasophon.* TO 'datasophon'@'%';
FLUSH PRIVILEGES;
```

**达梦初始化sql**

```sql
CREATE USER "DATASOPHON" IDENTIFIED BY "DATASOPHON" HASH WITH SHA512 NO SALT PASSWORD_POLICY 0 ENCRYPT BY "DATASOPHON"
 LIMIT FAILED_LOGIN_ATTEMPS 3, PASSWORD_LOCK_TIME 1, PASSWORD_GRACE_TIME 10 DEFAULT TABLESPACE "MAIN";
grant "DBA","RESOURCE","PUBLIC","VTI","SOI","SVI" to "DATASOPHON" with admin option;
grant CREATE SESSION to "DATASOPHON";
grant ALTER DATABASE,RESTORE DATABASE,CREATE USER,ALTER USER,DROP USER,CREATE ROLE,CREATE SCHEMA,CREATE TABLE,CREATE VIEW,CREATE PROCEDURE,CREATE SEQUENCE,CREATE TRIGGER,CREATE INDEX,CREATE CONTEXT INDEX,BACKUP DATABASE,CREATE LINK,CREATE REPLICATE,CREATE PACKAGE,CREATE SYNONYM,CREATE PUBLIC SYNONYM,ALTER REPLICATE,DROP REPLICATE,DROP ROLE,ADMIN ANY ROLE,ADMIN ANY DATABASE PRIVILEGE,GRANT ANY OBJECT PRIVILEGE to "DATASOPHON" with admin option;
CREATE SCHEMA "DATASOPHON" AUTHORIZATION "DATASOPHON";
COMMIT;
```

**启动api**

### 4、配置集群和docker harbor

#### 4.1配置集群

**登录api后对集群进行创建**

集群名称和集群编码随意

集群框架选择DDP-1.2.1

集群部署方式选择k8s

命名空间datasophon代码中已经写死

kubeConfig复制k8s主节点/etc/kubernetes/admin.conf内的所有内容，注意一定要复制全部内容

#### 4.2配置docker harbor

**所有节点都要操作，编辑daemon.json**

添加"insecure-registries": ["192.168.5.200:5000","registry.noah.com:5000"],

```shell
vim /etc/docker/daemon.json    
```

**添加完后重启docker,并login**

```shell
systemctl restart docker 
systemctl status docker  
docker login "192.168.5.200:5000" -u test -p Test@123
```

### 5、组件

**第一次安装镜像较大的组件前先docker pull到本地 不然安装会导致超时，安装失败**













