import React from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

const FeatureList = [
  {
    title: '原理介绍',
    Svg: require('@site/static/img/1.svg').default,
    description: (
      <>
        介绍各个组件核心原理和基本概念
      </>
    ),
  },
  {
    title: '部署安装',
    Svg: require('@site/static/img/2.svg').default,
    description: (
      <>
        介绍组件的部署安装过程，包括常见安装问题
      </>
    ),
  },
  {
    title: '功能介绍',
    Svg: require('@site/static/img/3.svg').default,
    description: (
      <>
        介绍系统的功能
      </>
    ),
  },
];

function Feature({Svg, title, description}) {
  return (
    <div className={clsx('col col--4')}>
      <div className="text--center">
        <Svg className={styles.featureSvg} role="img" />
      </div>
      <div className="text--center padding-horiz--md">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}

export default function HomepageFeatures() {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}
