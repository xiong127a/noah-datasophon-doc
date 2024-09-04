# Website
http://localhost:3000/noah-ndp-doc/

This website is built using [Docusaurus 2](https://docusaurus.io/), a modern static website generator.


### 开发目录介绍

[info.md](docs%2Finfo.md)  系统介绍

[deploy](docs%2Fdeploy) 平台部署

[components](docs%2Fcomponents) 组件介绍

[integrate](docs%2Fintegrate) 组件集成

[test](docs%2Ftest) 性能测试

[exception](docs%2Fexception) 常见问题


### Installation

```
$ yarn
```

### Local Development

```
$ yarn start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

### Build

```
$ yarn build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

### Deployment

Using SSH:

```
$ USE_SSH=true yarn deploy
```

Not using SSH:

```
$ GIT_USER=<Your GitHub username> yarn deploy
```

If you are using GitHub pages for hosting, this command is a convenient way to build the website and push to the `gh-pages` branch.
