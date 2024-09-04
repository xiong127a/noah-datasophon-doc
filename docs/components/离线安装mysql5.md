---
id: 离线安装mysql5
sidebar_position: 2
title: 离线安装mysql5
tags:
  - 离线安装mysql5
---
### **卸载自带的Mysql-libs（如果之前安装过mysql，要全都卸载掉）**

```java
rpm -qa | grep -i -E mysql\|mariadb | xargs -n1 sudo rpm -e --nodeps
```

### **将安装包和JDBC驱动上传到/opt/software，共计6个**

```java
01_mysql-community-common-5.7.16-1.el7.x86_64.rpm
02_mysql-community-libs-5.7.16-1.el7.x86_64.rpm
03_mysql-community-libs-compat-5.7.16-1.el7.x86_64.rpm
04_mysql-community-client-5.7.16-1.el7.x86_64.rpm
05_mysql-community-server-5.7.16-1.el7.x86_64.rpm
mysql-connector-java-5.1.27-bin.jar
```

### 安装MySQL

#### **安装mysql依赖**

```java
sudo rpm -ivh 01_mysql-community-common-5.7.16-1.el7.x86_64.rpm
```

```java
sudo rpm -ivh 02_mysql-community-libs-5.7.16-1.el7.x86_64.rpm
```

```java
sudo rpm -ivh 03_mysql-community-libs-compat-5.7.16-1.el7.x86_64.rpm
```

#### **安装mysql-client**

```java
sudo rpm -ivh 04_mysql-community-client-5.7.16-1.el7.x86_64.rpm
```

#### **安装mysql-server**

```java
sudo rpm -ivh 05_mysql-community-server-5.7.16-1.el7.x86_64.rpm
```

#### 启动mysql

```java
sudo systemctl start mysqld
```

#### 查看mysql密码

```java
sudo cat /var/log/mysqld.log | grep password
```

### 配置MySQL

**配置只要是root用户+密码，在任何主机上都能登录MySQL数据库。**

#### **用刚刚查到的密码进入mysql（如果报错，给密码加单引号）**

```java
mysql -uroot -p 'password'
```

#### 设置复杂密码(由于mysql密码策略，此密码必须足够复杂)

```java
set password=password("Qs23=zs32");
```

#### **更改mysql密码策略**

```java
set global validate_password_length=4;
```

```java
set global validate_password_policy=0;
```

#### **设置简单好记的密码**

```java
set password=password("123456");
```

#### **进入msyql库**

```java
use mysql
```

#### **查询user表**

```java
select user, host from user;
```

#### **修改user表，把Host表内容修改为%**

```java
update user set host="%" where user="root";
```

#### 刷新

```java
flush privileges;
```

#### 退出

```java
quit
```

#### 创建用户设置密码报错过于简单

```shell
set global validate_password_policy=0
set global validate_password_length=1;
SHOW VARIABLES LIKE 'validate_password%';
```
