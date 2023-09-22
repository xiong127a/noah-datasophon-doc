---
id: scala环境搭建
sidebar_position: 2
title: scala环境搭建
tags:
  - scala环境搭建
---
## windows

**1) 安装JDK 1.8（略）**

**2) 安装Scala2.11**

1. **解压文件：scala-2.11.8.zip，解压目录要求无中文无空格**
2. **配置环境变量**

![](img/scala环境搭建/1.png)

![](img/scala环境搭建/2.png)

**3) 环境测试**

**如果出现如下窗口内容，表示环境安装成功**

![](img/scala环境搭建/3.png)

---

## idea集成

**默认情况下IDEA不支持Scala的开发，需要安装Scala插件。**

![](img/scala环境搭建/4.png)

**默认情况，IDEA中创建项目时也不支持Scala的开发，需要添加Scala框架的支持。**

![](img/scala环境搭建/5.png)

**1) 创建Maven项目**

![](img/scala环境搭建/6.png)

![](img/scala环境搭建/7.png)

![](img/scala环境搭建/8.png)

**1)**增加**Scala**框架支持

**2)**创建类

**在**main**文件目录中创建**Scala**类**：**com.atguigu.bigdata.scala.HelloScala**

```scala
package com.atguigu.bigdata.scala

object HelloScala {
  def main(args: Array[String]): Unit = {
    println("Hello Scala")
  }
}
```

---

## linux集成

```scala
$ wget https://downloads.lightbend.com/scala/2.12.12/scala-2.12.12.rpm

$ rpm -ivh scala-2.12.12.rpm
```
