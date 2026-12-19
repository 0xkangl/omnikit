# Connection String Builder

以 Generators 工具 `/connection-string` 加入英文索引、搜索和命令面板。浏览器内将单主机配置实时生成为以下格式，支持从相同格式解析回填。只处理文本，不探测网络或验证凭据。凭据和输入不进持久化存储、页面地址或日志。默认遮盖密码，允许显式显示、分别复制完整或脱敏结果。脱敏移除密码及扩展参数值，保留主机、用户名、数据库和 TLS 模式，界面说明保留内容。

| 数据库 | 格式 | SSL/TLS 选择 |
| --- | --- | --- |
| [PostgreSQL](https://www.postgresql.org/docs/18/libpq-connect.html) | postgresql、[JDBC](https://jdbc.postgresql.org/documentation/use/) | sslmode 的六种模式 |
| [MySQL](https://dev.mysql.com/doc/refman/8.4/en/connecting-using-uri-or-key-value-pairs.html) | mysql、[JDBC](https://dev.mysql.com/doc/connector-j/en/connector-j-reference-jdbc-url-format.html) | ssl-mode、sslMode 的五种模式 |
| [MariaDB](https://mariadb.com/docs/connectors/mariadb-connector-nodejs/node-js-connection-options) | mariadb、[JDBC](https://mariadb.com/docs/connectors/mariadb-connector-j/using-tls-ssl-with-mariadb-java-connector) | ssl 布尔值、sslMode 的四种模式，仅显示可表达该配置的格式 |
| [MongoDB](https://www.mongodb.com/docs/manual/reference/connection-string-formats/) | mongodb、mongodb+srv（无端口） | tls 布尔值 |
| [Redis](https://redis.io/docs/latest/manual/cli/) | redis、rediss，数据库为非负索引 | 以协议选择 |
| [SQL Server](https://learn.microsoft.com/en-us/sql/connect/jdbc/building-the-connection-url) | Microsoft JDBC | encrypt 的 true、false、strict |
| [ClickHouse](https://clickhouse.com/docs/interfaces/http) | HTTP(S) 的 database 参数、[JDBC](https://clickhouse.com/docs/integrations/language-clients/java/jdbc) 的路径 | 以协议选择，默认端口随之调整 |

参数类 TLS 可选驱动默认值，此时不生成参数。用户名和密码接收原文，URI 各部分拆分后只解码一次，保留字面量加号和百分号。SQL Server 属性用大括号保护并双写右括号。[MariaDB Connector/J](https://github.com/mariadb-corporation/mariadb-connector-j/blob/main/src/main/java/org/mariadb/jdbc/Configuration.java#L771-L781) 直接读取属性值，遇到无法表达的分隔符应提示限制。不同客户端的额外参数语义由用户确认。

扩展参数按行增删，保留顺序，跳过空行，禁止覆盖独立字段。非法主机、端口、转义、冲突或不支持的格式需提示，避免复制无效结果。解析失败保留原表单、粘贴原文及其显隐状态，成功清空粘贴区并恢复遮盖。粘贴输入与解析按钮在工作台顶部独占一行。桌面上表单与结果并排，手机上单列，用户名和密码各占一行。

粘贴区默认遮盖整串原文。输入框右侧的显隐按钮支持键盘操作，切换时保留原文，与密码及生成结果的显隐相互独立。编辑和失焦保持当前显隐状态，手动清空、重置或切换数据库后粘贴区为空且恢复遮盖。显隐偏好不持久化。

工作台与相关工具之间的 Escaping reference 默认折叠，标题栏显示当前数据库，整行可展开或收起。切换数据库、编辑或重置表单时保留展开状态，重新加载页面时恢复折叠。静态 HTML 保留完整对照表。

转义对照表随数据库切换，按支持的格式列出固定字符样例、编码写法与解析原文，不使用真实凭据。保留空格示例，用文字说明非 ASCII 字符的编码规则。一般 URI 按 RFC 3986 组件编码兜底，驱动专属拼接和转义优先。未知协议拒绝解析。

兼容细节：PostgreSQL 的 `ssl=true` 按 [libpq](https://www.postgresql.org/docs/18/libpq-connect.html) 的 require 或 [pgJDBC](https://jdbc.postgresql.org/documentation/ssl/) 的 verify-full 解释。SQL Server 使用 serverName 和 portNumber 属性传 IPv6 地址。[ClickHouse JDBC](https://github.com/ClickHouse/clickhouse-java/blob/main/jdbc-v2/src/main/java/com/clickhouse/jdbc/internal/JdbcConfiguration.java) 不接受的空白属性值或单个等号只提供 HTTP(S) 结果，并提示原因。

## SSL/TLS 选项说明

选择器下方展示当前模式的含义和适用场景，可展开同一数据库的选项对照表，直接选择模式。说明覆盖当前支持的每个值，区分不启用、可回退、强制加密、证书与主机名校验。默认行为按客户端及版本说明，MongoDB 单独区分普通和 SRV 地址。说明以驱动的常规配置为前提，额外参数可能改变验证行为。

复用已有选择器的候选值和更新逻辑。切换数据库、SRV、重置、解析成功时同步更新，查看或收起对照表不更改输入、默认值或输出。移动端和键盘可以操作，选择器关联当前说明。

参考 [Redis URL](https://redis.io/docs/latest/develop/clients/connection-urls/)、[MongoDB 连接选项](https://www.mongodb.com/docs/manual/reference/connection-string-options/)、[PostgreSQL](https://www.postgresql.org/docs/18/libpq-ssl.html)、[MySQL Connector/J](https://dev.mysql.com/doc/connector-j/en/connector-j-connp-props-security.html)、[SQL Server JDBC](https://learn.microsoft.com/en-us/sql/connect/jdbc/setting-the-connection-properties) 及上表中的驱动文档。
