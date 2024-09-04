---
id: Hadoop读写能力测试
sidebar_position: 2
title: Hadoop读写能力测试
tags:
  - Hadoop读写能力测试
---
**基于hadoop官方测试工具TestDFSIO进行读写速率测试**

# 顺序写

**测试写入10个大小为1GB文件**

**写入吞吐量为 12.89 MB/s**

```shell
hadoop jar /opt/datasophon/hadoop-3.3.3/share/hadoop/mapreduce/hadoop-mapreduce-client-jobclient-3.3.3-tests.jar TestDFSIO -write -nrFiles 10 -size 1GB -bufferSize 134217728 -resFile /tmp/TestDFSIOwrite.log
```

![](img/Hadoop读写能力测试/1.png)

# 顺序读

**读取10个大小为1GB文件**

**读取速率为109.8 MB/s**

```shell
hadoop jar /opt/datasophon/hadoop-3.3.3/share/hadoop/mapreduce/hadoop-mapreduce-client-jobclient-3.3.3-tests.jar TestDFSIO -read -nrFiles 10 -size 1GB -bufferSize 134217728 -resFile /tmp/TestDFSIOread.log
```

![](img/Hadoop读写能力测试/2.png)
