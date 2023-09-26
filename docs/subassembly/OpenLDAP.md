---
id: OpenLDAP
sidebar_position: 50
title: OpenLDAP
tags:
  - OpenLDAP
---
## 介绍

### 简介

LDAP（Light Directory Access Portocol），它是基于X.500标准的轻量级目录访问协议

**轻型目录访问协议**（Lightweight Directory Access Protocol，LDAP）

包含两部分：目录、访问协议

目录是一个为查询、浏览和搜索而优化的数据库，它成树状结构组织数据，类似文件目录一样,目录数据库和关系数据库不同，它有优异的读性能，但写性能差，并且没有事务处理、回滚等复杂功能，不适于存储修改频繁的数据。

OpenLDAP是LDAP基于开源的一种实现，现已被包含在众多流行的Linux发行版中
### 背景

历史原因，LDAP 协议诞生于 1988 年，比万维网的诞生还要早

### 优势特性

LDAP是开放的Internet标准，市场上或者开源社区的绝大多数软件都支持LDAP协议。简单来说，LDAP协议最大的好处就是能统一管理用户密码.

OpenLDAP 目录服务有以下10 个优点。

* OpenLDAP 是一个跨平台的标准互联网协议，它基于X.500 标准协议。
* OpenLDAP 提供静态数据查询搜索，不需要像在关系数据中那样通过SQL 语句维护数据库信息。
* OpenLDAP 基于推和拉的机制实现节点间数据同步，简称复制（replication）并提供基于TLS、SASL 的安全认证机制，实现数据加密传输以及Kerberos 密码验证功能。
* OpenLDAP 可以基于第三方开源软件实现负载（LVS、HAProxy）及高可用性解决方案，24 小时提供验证服务，如Headbeat、Corosync、Keepalived 等。
* OpenLDAP 数据元素使用简单的文本字符串（简称LDIF 文件）而非一些特殊字符，便于维护管理目录树条目。 章
* OpenLDAP 可以实现用户的集中认证管理，所有关于账号的变更，只须在OpenLDAP 服务器端直接操作，无须到每台客户端进行操作，影响范围为全局。
* OpenLDAP 默认使用协议简单如支持TCP/ZP 协议传输条目数据，通过使用查找操作实现对目录树条目信息的读写操作，同样可以通过加密的方式进行获取目录树条目信息。
* OpenLDAP 产品应用于各大应用平台（Nginx、HTTP、vsftpd、Samba、SVN、Postfix、OpenStack、Hadoop 等）、服务器（HP、IBM、Dell 等）以及存储（EMC、NetApp 等）控制台，负责管理账号验证功能，实现账号统一管理。
* OpenLDAP 实现具有费用低、配置简单、功能强大、管理容易及开源的特点。
* OpenLDAP 通过ACL（Access Control List）灵活控制用户访问数据的权限，从而保证数据的安全性。

## 核心概念

要求：将组件的核心内容，一条一条的进行解释，核心内容需要附上官方架构图

### 目录架构

1、互联网命名组织架构

LDAP 的目录信息是以树形结构进行存储的，在树根一般定义国家（c=CN）或者域名（dc=com），其次往往定义一个或多个组织（organization，o）或组织单元（organization unit，ou）。一个组织单元可以包含员工、设备信息（计算机/打印机等）相关信息。例如uid=babs，ou=People，dc=example，dc=com。

![](img/OpenLDAP/1.png)

2、企业级命名组织架构

```
企业级命名（传统命名）组织架构的示例
```

![](img/OpenLDAP/2.png)

### schema 概念

schema 是一个标准，定义了OpenLDAP 目录树对象和属性存取方式，这也是OpenLDAP 能够存储什么数据类型的取决因素。因此数据有什么属性等均根据schema 来实现。OpenLDAP 默认的schema 文件一般存放在/etc/openldap/schema/目录下，此目录下每个文件定义了不同的对象类和属性。如果想引用额外的schema，只需要在配置文件中通过include 包含所指定的schema 即可

### objectClass 类

LDAP中，一个条目必须包含一个objectClass属性，且需要赋予至少一个值。每一个值将用作一条LDAP条目进行数据存储的模板；模板中包含了一个条目必须被赋值的属性和可选的属性。

objectClass有着严格的等级之分，最顶层是top和alias。

objectClass可分为以下3类：

* 结构型（Structural） ：如person和organizationUnit；
* 辅助型（Auxiliary） ：如extensibeObject；
* 抽象型（Abstract） ：如top，抽象型的objectClass不能直接使用。

在OpenLDAP的schema中定义了很多objectClass，下面列出部分常用的objectClass的名称。

● account

● alias

● dcobject

● domain

● ipHost

● organization

● organizationalRole

● organizationalUnit

● person

● organizationalPerson

● inetOrgPerson

● residentialPerson

● posixAccount

● posixGroup

### Attribute（属性)

**常见的Attribute含义如下** :

* **dn** （Distinguished Name）：区分名称，LDAP中每个条目都有自己的dn，dn是该条目在整棵树中的唯一标识，如同文件系统中，带路径的文件名就是DN。
* **rdn** （Relative dn）：相对区别名称，好比linux中的相对路径。
* **dc** （Domain Component）：域名组件。其格式是将完整的域名分成几部分，如将[example.com](https://example.com)变成dc=example,dc=com。
* **uid** （User ID）：用户ID，如merle.chang。
* **ou** （Organization Unit）：组织单元。
* **cn** （Common Name）：公共名称。
* **sn** （surname）：姓氏。
* **c** （Country）：国家，如“CN”或者“US”。
* **o** （Organization）：组织名，如中华人民共和国公安局。

**对于不同的objectClass，通常具有一些必设属性值和一些可选属性值**

下面列出部分常用objectClass要求必设的属性。

● account：userid。

● organization：o。

● person：cn和sn。

● organizationalPerson：与person相同。

● organizationalRole：cn。

● organizationUnit：ou。

● posixGroup：cn、gidNumber。

● posixAccount：cn、gidNumber、homeDirectory、uid、uidNumber。

作者：yuhan_sining

链接：[https://www.jianshu.com/p/cce418c6a745](https://www.jianshu.com/p/cce418c6a745)

来源：简书

著作权归作者所有。商业转载请联系作者获得授权，非商业转载请注明出处。

### **LDIF 文件**

LDIF（LDAP Data Interchanged Format）的轻量级目录访问协议数据交换格式的简称，是存储LDAP 配置信息及目录内容的标准文本文件格式,以方便用户创建、阅读和修改;

例： 下图是要创建的结构，

![](img/OpenLDAP/3.png)

LDIF文件定义如下

```
#根节点
dn:dc=dlw,dc=com   #唯一标识
objectclass:top   
objectclass:dcobject
objectclass:organization
dc:dlw
o:dlw,Inc.

 #根节点dc=dlw, dc=com
dn:ou=managers, dc=dlw, dc=com #唯一标识
ou:managers
objectclass:organizationalUnit

## dlw
dn:cn=dlw,ou=managers,dc=dlw,dc=com #唯一标识
cn:dlw
sn:dongliwei
objectclass:person

## test
dn:cn=test,ou=managers,dc=dlw,dc=com #唯一标识
cn:test
sn:Test User
objectclass:person
```

## [**局限性**](https://docs.timescale.com/use-timescale/latest/limitations/#limitations)

要求：介绍组件自身的一些局限性

### 写时复制

### ...

## 安装运维

### **安装**

#### yum安装

```
### 安装
yum -y install openldap compat-openldap openldap-clients openldap-servers openldap-servers-sql openldap-devel migrationtools
## 查看版本
slapd -VV
```

#### 配置OpenLDAP

1. 设置管理员密码：`<span>slappasswd</span>` 输入 `<span>123456</span>`。

返回内容：{SSHA}TuL3wO8/1/WieMvEPHEP17DdyQS/ypcx为输生成的管理密文密码，保存加密后的密码字段，配置文件中会使用到

1. **修改olcDatabase={2}hdb.ldif文件**

```
vim /etc/openldap/slapd.d/cn=config/olcDatabase\=\{2\}hdb.ldif

#修改后的内容  注意：olcRootPW：后面是tab符，不是空格
olcSuffix: dc=test,dc=com
olcRootDN: cn=root,dc=test,dc=com
olcRootPW:     密码的密文
```

1. ** 修改olcDatabase={1}monitor.ldif文件**

```
vim /etc/openldap/slapd.d/cn=config/olcDatabase\=\{1\}monitor.ldif

## 修改后的内容
olcAccess: {0}to * by dn.base=”gidNumber=0+uidNumber=0,cn=peercred,cn=external,cn=auth” read by dn.base=”cn=root,dc=test,dc=com” read by * none
```

![](img/OpenLDAP/4.png)

1. 验证OpenLDAP的基本配置 `<span> slaptest -u</span>`

![](img/OpenLDAP/5.png)

1. 重启服务

```
systemctl enable slapd
systemctl start slapd
systemctl status slapd

#查看进程
netstat -antup | grep 389
```

#### **配置OpenLDAP数据库**

OpenLDAP默认使用的数据库是BerkeleyDB，/var/lib/ldap/就是BerkeleyDB数据库默认存储的路径。

```
#复制配置
cp /usr/share/openldap-servers/DB_CONFIG.example /var/lib/ldap/DB_CONFIG
chown ldap:ldap -R /var/lib/ldap
chmod 700 -R /var/lib/ldap
ll /var/lib/ldap/
```

![](img/OpenLDAP/6.png)

#### **导入基本Schema**

```
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/cosine.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/core.ldif 
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/collective.ldif 
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/corba.ldif 
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/duaconf.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/dyngroup.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/inetorgperson.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/java.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/misc.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/nis.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/openldap.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/pmi.ldif
ldapadd -Y EXTERNAL -H ldapi:/// -f /etc/openldap/schema/ppolicy.ldif
```

#### **修改migrate_common.ph文件**

```
vim /usr/share/migrationtools/migrate_common.ph +71

#修改为如下内容
$DEFAULT_MAIL_DOMAIN = “test.com”;
$DEFAULT_BASE = “dc=test,dc=com”;
$EXTENDED_SCHEMA = 1;
```

#### **添加用户及用户组**

默认情况下OpenLDAP是没有普通用户的，但是有一个管理员用户。管理用户就是前面我们刚刚配置的root。

现在我们把系统中的用户，添加到OpenLDAP中。为了进行区分，我们现在新加两个用户ldapuser1和ldapuser2，和两个用户组ldapgroup1和ldapgroup2，如下

```
## 添加用户组
groupadd ldapgroup1
groupadd ldapgroup2

#添加用户并设置密码
useradd -g ldapgroup1 ldapuser1
useradd -g ldapgroup2 ldapuser2
echo '123456' | passwd --stdin ldapuser1
echo '123456' | passwd --stdin ldapuser2

#把刚刚添加的用户和用户组提取出来，这包括该用户的密码和其他相关属性:
grep ":10[0-9][0-9]" /etc/passwd > /root/users
grep ":10[0-9][0-9]" /etc/group > /root/groups
cat users
cat groups

#根据上述生成的用户和用户组属性，使用migrate_passwd.pl文件生成要添加用户和用户组的ldif:
/usr/share/migrationtools/migrate_passwd.pl /root/users > /root/users.ldif
/usr/share/migrationtools/migrate_group.pl /root/groups > /root/groups.ldif
cat users.ldif
cat groups.ldif

#导入用户及用户组到OpenLDAP数据库
vim /root/base.ldif
```

#### 导入用户

```
#导入用户及用户组到OpenLDAP数据库
vim /root/base.ldif

#填入内容如下，此为构建顶级的节点：
dn: dc=test,dc=com
o: test com
dc: test
objectClass: top
objectClass: dcObject
objectclass: organization

dn: cn=root,dc=test,dc=com
cn: root
objectClass: organizationalRole
description: Directory Manager

dn: ou=People,dc=test,dc=com
ou: People
objectClass: top
objectClass: organizationalUnit

dn: ou=Group,dc=test,dc=com
ou: Group
objectClass: top
objectClass: organizationalUnit

## 导入
ldapadd -x -W -D "cn=root,dc=test,dc=com" -f /root/base.ldif
ldapadd -x -W -D "cn=root,dc=test,dc=com" -f /root/users.ldif
ldapadd -x -W -D "cn=root,dc=test,dc=com" -f /root/groups.ldif

#查看BerkeleyDB数据库文件
ll /var/lib/ldap/
```

#### **查询OpenLDAP的相关信息**

```
#查询OpenLDAP的相关信息
ldapsearch -x -b "dc=test,dc=com" -H ldap://127.0.0.1

#查询添加的OpenLDAP用户信息:
ldapsearch -LLL -x -D 'cn=root,dc=test,dc=com' -w "123456" -b 'dc=test,dc=com' 'uid=ldapuser1'
 
#查询添加的OpenLDAP用户组信息:
ldapsearch -LLL -x -D 'cn=root,dc=ilanni,dc=com' -w "123456" -b 'dc=ilanni,dc=com' 'cn=ldapgroup1'
```

#### **memberOf 模块**

**开启memberof支持**

ldap的group是一种单独的类型objectClass: groupOfNames， 有个字段叫做member, value就是entry的dn。如此，实现了group-user的映射关系。

我们可以通过group来查询member，然而，并不能通过user直接获取到group。这在配置第三方系统的时候，没办法做group认证，比如airflow要求输入group filter, 默认通过memberof的属性值来获取group。gitlab如果要做分组进行登录限制要求输入 memberof 的属性值来获取 group。所以，理论上user应该有个字段叫做memberof,value是group。

```
## 添加文件
vim /root/add_module_group.ldif
## 输入如下内容，
dn: cn=module{0},cn=config
objectClass: olcModuleList
cn: module{0}
olcModulepath: /usr/lib64/openldap
olcModuleload: {0}memberof.la

dn: olcOverlay={0}memberof,olcDatabase={2}hdb,cn=config
objectClass: olcMemberOf
objectClass: olcOverlayConfig
objectClass: olcConfig
objectClass: top
olcOverlay: {0}memberof

#应用ldap 配置
 ldapadd -Q -Y EXTERNAL -H ldapi:/// -f memberof_load_configure.ldif

#测试添加组
vim /root/addgroup.ldif
## 输入如下内容：
dn: cn=gitlab,ou=Group,dc=test,dc=com
objectClass: top
objectClass: groupOfNames
cn: gitlab
member: uid=testuser,ou=People,dc=test,dc=com

#添加组
ldapadd -x -W -D "cn=root,dc=test,dc=com" -f addgroup.ldif

#查看组
ldapsearch -H ldapi:/// -x -D "cn=root,dc=test,dc=com" -w 123456 -b "uid=testuser,ou=People,dc=test,dc=com"
```

#### 使用工具查看

ldap admin

![](img/OpenLDAP/7.png)

### 运维

```
systemctl enable slapd
systemctl start slapd
systemctl status slapd

systemctl stop slapd
systemctl disable slapd

#查看进程
netstat -antup | grep 389
```

### 异常处理
