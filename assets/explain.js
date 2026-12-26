/* Plain-language explanations with an example for every line of the map.
   Lookup order: "<group>/<path>", then "<group>:<name>", then "*:<name>".
   Examples use one generic app with a list feature (feature-a) and a map feature (feature-b), so they connect to each other. */
(function () {
  const L = (en, zh) => ({ en, zh });
  const E = (say, eg) => ({ say, eg });
  window.HB.EXPLAIN = {
    root: E(
      L("Puts every sub-repo's content together into the full website, and publishes it.", "把所有子仓库的内容合在一起，变成完整的网站，并发布出去。"),
      L("The main repo is called <app>-main. A few minutes after a sub-repo merges a change, the new version shows up here on its own.", "主仓库叫 <app>-main。任何一个子仓库合并改动后，几分钟内，最新内容就会自动出现在这里。")),
    "00/README.md": E(
      L("The front page of the project. Anyone new reads this first.", "项目的“首页说明”，第一次接触项目的人先读它。"),
      L("Three parts: what the app is, who it is for and who funds it, with the site, staging and handbook links; a table of teams, sub-repos and managers; the rules for taking part (PR → smoke tests → manager merges → check on staging → update the work log on the portal and the README → Friday release).", "三部分：项目简介（做什么、给谁用、经费来源，附主站、测试站和手册网址）；团队与功能表（团队、子仓库、负责什么、manager）；参与规则（提 PR → 通过冒烟测试 → manager 合并 → 测试站检查 → 在 portal 更新工作日志和 README → 周五上线）。")),
    "00/RULES.md": E(
      L("The rules everyone follows, in thirteen short lines. A copy lands in every sub-repo's _shared/.", "所有人都要遵守的 13 条规则，每条一句话。会复制到每个子仓库的 _shared/ 里。"),
      L("For example: “never change another repo's code or tables”; “you may use datasets and code in _shared/, but copy code into your own repo instead of importing it, because its owner may change it at any time”.", "比如“禁止跨仓库修改别人的代码和数据表”“可以用 _shared/ 里别人的数据集和代码，但代码建议复制一份，不要直接引用，因为别人随时可能修改”。")),
    "*:data.md": E(
      L("Every table in the project and every column of each table, made from each repo's schema.ts. Before building, look here to see which data exists and what each column holds.", "全项目所有数据表和每张表的列，由各仓库的 schema.ts 自动生成。开发前先看这里：有哪些数据、每一列存什么。"),
      L("Feature B needs a child's age: data.md shows family_members in login has age_group (e.g. 3–5) and can be read with GET /api/children.", "功能 B 需要孩子的年龄：查 data.md 发现 login 的 family_members 表有 age_group（年龄段，比如 3–5），用 GET /api/children 就能取。")),
    "*:AI_README.md": E(
      L("The project explained for AI: how it is made, how changes go live, what AI may and may not do, how data is split. Every AI reads it before working.", "写给 AI 的项目说明：项目怎么组成、改动怎么上线、AI 能做什么和不能做什么、数据怎么分。每个 AI 干活前先读它。"),
      L("An AI working in <app>-login reads _shared/AI_README.md and knows: change only this repo; if another repo needs a change, remind the user to raise it at the team meeting.", "在 <app>-login 里干活的 AI 读了 _shared/AI_README.md 就知道：只改这个仓库；别的仓库需要改，就提醒用户在组会上向团队成员汇报。")),
    "00/docs/": E(
      L("More detailed technical notes, kept together in one folder.", "更详细的技术文档，放在一个文件夹里。"),
      L("To find “which tables does the project have?” or “how do we deploy?”, look here.", "想查“项目里一共有哪些数据表”或“服务器怎么部署”，就来这里找。")),
    "00/docs/data.md": E(
      L("Every table in the project and every column of each table, with its endpoints. Made by a script from each repo's schema.ts; nobody writes it by hand. Sent to every repo as _shared/data.md.", "全项目所有数据表、每张表的列和对应接口，由脚本根据各仓库的 schema.ts 自动生成，不用手写。会发到每个仓库的 _shared/data.md。"),
      L("Part one lists every table (with a “personal info” column); part two lists each table's columns, for example family_members: parent_id, nickname, gender, age_group.", "第一部分列出所有表（其中“含个人信息”一列标出要小心的表）；第二部分列出每张表的列，比如 family_members：parent_id、nickname、gender、age_group。")),
    "00/docs/ops.md": E(
      L("Notes on running the server: where it is, how to release, how to roll back, backups, and the list of keys.", "运维笔记：服务器在哪、怎么上线、出问题怎么退回、备份，以及密钥清单。"),
      L("“Server at x.x.x.x; roll back with …; backups kept for 1, 3 and 7 days; keys: DATABASE_URL (database address), MAP_API_KEY (map service).”", "比如“服务器地址 x.x.x.x；回滚命令是 ……；备份保留 1 天、3 天、7 天三份；密钥：DATABASE_URL（数据库地址）、MAP_API_KEY（地图服务）”。")),

    /* _shared/ in every sub-repo */
    "*:_shared/": E(
      L("The shared cupboard inside each sub-repo, filled by main: project intro, rules, the page templates, and the fake data of login and every feature. Use it; never change it.", "每个子仓库里的“公共资料柜”，由主仓库自动放进来：项目说明、规则、页面样板、login 和所有功能的假数据等。只能看和用，不能改。"),
      L("A developer who wants to know “which slots does the home page have?” opens _shared/preview/home.html. To test with fake users, they use _shared/mock/login/.", "想知道“首页有哪几个空位”，打开 _shared/preview/home.html 就行；要用假用户测试，直接用 _shared/mock/login/。")),

    /* names that mean the same everywhere */
    "*:siteframe_vis_AI_README.md": E(
      L("Notes for AI that only apply to this repo. Everything general is in _shared/AI_README.md and _shared/RULES.md.", "只写这个仓库特有的 AI 注意事项；通用的内容在 _shared/AI_README.md 和 _shared/RULES.md 里。"),
      L("preview/ is the standard: build pages/views/ strictly from it, label every empty part in preview/ with the small app that goes there, and keep sitemap.ts the same; before renaming or removing a part of a page, remind the user to raise it at the team meeting.", "preview/ 是标准：pages/views/ 严格照着它写；preview/ 里每个空位都要标明放哪个小 App，并和 sitemap.ts 保持一致；页面里的某一块要改名或删除，先提醒用户在组会上说明。")),
    "*:login_AI_README.md": E(
      L("Notes for AI that only apply to this repo. Everything general is in _shared/AI_README.md and _shared/RULES.md.", "只写这个仓库特有的 AI 注意事项；通用的内容在 _shared/AI_README.md 和 _shared/RULES.md 里。"),
      L("Never store plain passwords; read and write data only through data/access.ts; a parent may only see their own children; any change to who may open what needs a smoke test; user tables only gain columns.", "不保存明文密码；读写数据只通过 data/access.ts；家长只能看到自己的孩子；改了权限一定要加冒烟测试；用户表只加列，不删不改名。")),
    "*:feature-<name>_AI_README.md": E(
      L("Notes for AI that only apply to this repo. Everything general is in _shared/AI_README.md and _shared/RULES.md.", "只写这个仓库特有的 AI 注意事项；通用的内容在 _shared/AI_README.md 和 _shared/RULES.md 里。"),
      L("Table names start with the feature name; the feature goes only in the part of the page the page map gives it; copy code from _shared/ instead of importing it.", "表名以功能名开头；只放进页面地图给的那一块；用 _shared/ 里的代码要复制一份，不要直接引用。")),
    "*:assets/": E(
      L("Pictures and icons this repo uses. Main sends them to every repo's _shared/assets/<this repo>/, this repo included.", "这个仓库用到的图片和图标。主仓库会把它们发到每个仓库的 _shared/assets/<本仓库名>/，包括本仓库自己。"),
      L("Feature B wants to show feature A's icon: it finds it in _shared/assets/<feature-a>/ and uses it as it is.", "功能 B 想显示功能 A 的图标，在 _shared/assets/<feature-a>/ 里找到，原样使用就行。")),
    "*:schema.ts": E(
      L("The only hand-written description of the tables: which columns each table has, with a short comment on each. The program creates the tables from it, and docs/data.md is made from it.", "唯一手写的数据表说明：每张表有哪些列，每列旁边写一句注释。程序根据它建表，docs/data.md 也由它自动生成。"),
      L("users: id, email, role, created_at; no two users share an email.", "users 表有 id、email、role、created_at 四列，邮箱不能重复。")),
    "*:migrations/": E(
      L("Work orders for the database on the server: each one says how to change the tables from the old shape to the new one, without losing the data already there. Made by a tool from schema.ts; never edited by hand.", "给服务器数据库的工单：每一张写着怎么把表从旧样子改成新样子，已有的数据不会丢。由工具根据 schema.ts 自动生成，不要手改。"),
      L("0002_add_interest.sql: “add an interest column to family_members; it may be empty”. On release, main runs it once on the server.", "0002_add_interest.sql：“给 family_members 表加一列 interest（兴趣），可以为空”。上线时主仓库在服务器上执行一次。")),
    "*:access.ts": E(
      L("The only way to read or write these tables. On a developer's computer it uses the fake data in mock/; on staging and production it uses the real database on the server. The calling code never changes.", "读写这些表的唯一窗口。在开发人员自己的电脑上，它读 mock/ 里的假数据；在测试站和主站，它读服务器上的真实数据库。调用它的代码一行不用改。"),
      L("A page calls getUser(42): on your computer it gets fake user 42 from mock/, after release the real user 42.", "页面调用 getUser(42)：在你电脑上拿到的是 mock/ 里的假用户 42，上线后拿到的是真实的 42 号用户。")),
    "*:mock/": E(
      L("Fake data made up from schema.ts: same columns, invented values, never copied from real data. Used during development and automatic checks.", "根据 schema.ts 编出来的假数据：列和格式一样，内容是虚构的，绝不从真实数据复制。开发和自动检查时用。"),
      L("users.json holds five made-up people: user A, editor B, an admin…", "users.json 里写着 5 个编出来的人：普通用户 A、编辑 B、管理员……")),
    "*:tests/smoke/": E(
      L("Smoke tests: quick checks of the few things that must never break.", "“冒烟测试”：只检查最基本、最不能坏的几件事，很快跑完。"),
      L("Every page opens, and the navigation bar and footer are there.", "每个页面都能打开，导航栏和页脚都在。")),
    "*:design/": E(
      L("What things look like. Only display, no logic.", "界面，只负责“长什么样”，不管逻辑。"),
      L("The pages and the parts on them.", "页面和页面上的各种零件。")),
    "*:ui/": E(
      L("Small screen parts that pages are built from.", "界面里的小零件，页面由它们拼成。"),
      L("A button, an input box, a tag.", "一个按钮、一个输入框、一个小标签。")),
    "*:views/": E(
      L("Whole screens, put together from the small parts.", "一整个页面的画面，由小零件拼起来。"),
      L("One complete page.", "一个完整的页面。")),
    "*:function/": E(
      L("The logic behind the screens: what happens, not what it looks like.", "界面背后的逻辑：只负责“怎么做”，不管长什么样。"),
      L("What happens after someone presses a button.", "用户按下按钮之后发生的事。")),
    "*:api/": E(
      L("Endpoints: the addresses the page calls to get or send data. One file each.", "接口：页面向服务器要数据或交数据时调用的地址，每个接口一个文件。"),
      L("GET /api/me returns “who am I”.", "GET /api/me 返回“我是谁”。")),
    "*:data/": E(
      L("This repo's own tables.", "这个仓库自己的数据表。"),
      L("Each table has notes, a header, a change log, a read/write window and fake data.", "每张表都有说明、表头、修改记录、读写窗口和假数据。")),
    "*:README.md": E(
      L("This repo's description: what is in it and how it is organised.", "这个仓库的说明：里面有什么、怎么组织的。"),
      L("The first file to open in any repo.", "进入任何一个仓库，第一个要打开的文件。")),

    /* 01 siteframe_vis */
    "01/README.md": E(
      L("What this repo holds: what the site frame looks like, which pages exist, what each slot is called.", "这个仓库的说明：网站外框长什么样、有哪些页面、每个空位叫什么。"),
      L("Read it to find out “on which page, and in which spot, will my feature appear?”", "想知道“一个功能会出现在哪一页、哪个位置”，看这里。")),
    "01/pages/": E(
      L("The core of this repo: which pages the site has (sitemap.ts) and the skeleton of each page (views/). The two always match.", "这个仓库的核心：网站有哪些页面（sitemap.ts），以及每页的骨架（views/）。两者一一对应。"),
      L("sitemap.ts lists the home page with two parts; views/home.tsx draws a page with those two empty parts.", "sitemap.ts 里写了首页分两块；views/home.tsx 就画出一个留着这两个空位的页面。")),
    "01/pages/sitemap.ts": E(
      L("Every page of the site: its address, who may see it, and which small app's page goes in each part. Main reads it to build the site; without it nothing can be put together. Kept the same as preview/.", "网站每个页面的网址、谁能看、每块放哪个小 App 的哪个页面。主仓库照着它拼出网站：没有它，网站就拼不起来。和 preview/ 保持一致。"),
      L("/ : everyone; left: feature A's list, right: feature B's map. /account : signed-in users; the whole page: login's account page.", "/ 首页：所有人能看；左边放功能 A 的列表，右边放功能 B 的地图。/account：登录后才能看；整页放 login 的账号设置页。")),
    "01/pages/views/": E(
      L("The skeleton of each page as code, built strictly from design/preview/: navigation bar, footer and the empty parts.", "每个页面骨架的代码，严格照着 design/preview/ 写：导航栏、页脚和空位。"),
      L("home.tsx: navigation bar on top, two empty parts called left and right, footer at the bottom.", "home.tsx：上面导航栏，中间两个空位 left 和 right，下面页脚。")),
    "01/design/": E(
      L("How the frame looks: colors, type, small parts and previews.", "外框的样子：颜色、字体、小零件和预览图。"),
      L("Change the main color here and the whole frame changes.", "在这里改主色，整个外框都跟着变。")),
    "01/design/styles/": E(
      L("Colors, type and spacing of the frame, kept in one place. Features keep their own.", "外框的颜色、字体、间距，集中放在一起。各功能有自己的样式，不受它限制。"),
      L("Change the main color from green to blue in one line; the navigation bar and footer both change.", "把主色从绿色改成蓝色，只改一行，导航栏和页脚都会变。")),
    "01/design/styles/colors.ts": E(
      L("Every color the frame uses.", "外框用到的所有颜色。"),
      L("Main green #2E7D32, white background, error red #D32F2F.", "主色 #2E7D32、背景白色、错误提示红色 #D32F2F。")),
    "01/design/styles/typography.ts": E(
      L("Fonts and text sizes of the frame.", "外框用到的字体和字号。"),
      L("Headings 24 px bold, body text 16 px.", "标题 24 号粗体，正文 16 号。")),
    "01/design/styles/spacing.ts": E(
      L("Gaps between things and how round the corners are.", "元素之间的距离和圆角大小。"),
      L("16 px between cards, 8 px rounded corners on buttons.", "卡片之间隔 16 像素，按钮圆角 8 像素。")),
    "01/design/ui/": E(
      L("Small parts the frame itself uses.", "外框自己用的小零件。"),
      L("The menu in the top bar, the “Sign out?” confirm box.", "顶部导航里的菜单、“确定退出吗？”的确认框。")),
    "01/design/preview/": E(
      L("The standard for how the site looks: one HTML page per page, each empty part labelled with the small app that goes there. pages/views/ is built strictly from it. Sent to every repo's _shared/preview/.", "网站长什么样的标准：每个页面一张 HTML 预览图，每个空位都标着放哪个小 App。pages/views/ 严格照着它写。会发到每个仓库的 _shared/preview/。"),
      L("home.html: a grey box “left · feature A” beside one “right · feature B”. Whoever builds feature A sees how much room it gets.", "home.html：左边灰框写着“left · 功能 A”，右边写着“right · 功能 B”。做功能 A 的人一看就知道自己占多大地方。")),
    "01/assets/": E(
      L("Logo, icons and pictures. Sent to every repo as _shared/assets/siteframe_vis/.", "Logo、图标和图片。会发到每个仓库的 _shared/assets/siteframe_vis/。"),
      L("The logo, the small icon in the browser tab.", "Logo、浏览器标签上的小图标。")),
    "01/tests/smoke/": E(
      L("Smoke tests for the frame.", "外框的冒烟测试。"),
      L("Every page opens; sitemap.ts, views/ and preview/ list the same pages and the same empty parts.", "每个页面都能打开；sitemap.ts、views/ 和 preview/ 里的页面和空位完全对得上。")),
    "02/README.md": E(
      L("What this repo does: how people sign in, which roles exist, and what each role may do.", "这个仓库的说明：怎么登录、有哪些角色、每个角色能做什么。"),
      L("Sign in with email or Google; roles are user, editor and admin; only admins reach the admin pages.", "支持邮箱和 Google 登录；角色有普通用户、编辑、管理员；只有管理员能进后台。")),
    "02/pages/": E(
      L("Each page of this small app, one file per page, built strictly from the top-level preview in _shared/preview/. File names match the names used there.", "这个小 App 的每个页面，一个页面一个文件，严格照着 _shared/preview/ 里的预览图做出来。文件名和预览图里写的名字一致。"),
      L("The preview shows “login · sign-in page”; login.tsx builds exactly that page.", "预览图里写着“login · 登录页”，login.tsx 就照着它把登录页做出来。")),
    "02/pages/login.tsx": E(
      L("The sign-in page.", "登录页。"),
      L("Email box + password box + “Sign in” button + “Forgot password?” link, as in the preview.", "邮箱输入框 + 密码输入框 + “登录”按钮 + “忘记密码？”链接，和预览图一样。")),
    "02/pages/signup.tsx": E(
      L("The sign-up page.", "注册页。"),
      L("Email, password, repeat password, “Create account” button.", "邮箱、密码、再次输入密码、“注册”按钮。")),
    "02/pages/forgot-password.tsx": E(
      L("The forgot-password page.", "忘记密码页。"),
      L("Enter your email; a reset link is sent.", "输入邮箱，系统发一封重设密码的邮件。")),
    "02/pages/account.tsx": E(
      L("The account settings page.", "账号设置页。"),
      L("Change user name, avatar and password.", "修改用户名、头像和密码。")),
    "02/design/": E(
      L("The pieces the pages are built from: colors, type and small parts. How the pages look is set by the top-level preview.", "页面用到的样式和零件：颜色、字体、小零件。页面长什么样，以顶层的预览图为准。"),
      L("The sign-in button and input boxes are made here, matching the preview.", "登录按钮、输入框在这里做，样子和预览图一致。")),
    "02/design/styles/": E(
      L("Colors and type of the sign-in pages, matching the top-level preview.", "登录页面的颜色和字体，和顶层的预览图一致。"),
      L("The preview uses blue buttons; styles/ sets that blue once for all sign-in pages.", "预览图里按钮是蓝色，styles/ 里设定一次，所有登录页面都用这个蓝色。")),
    "02/design/ui/": E(
      L("Small parts used on the sign-in pages.", "登录页面上的小零件。"),
      L("An email box, a “Sign in with Google” button, a role tag showing “Admin”.", "邮箱输入框、“用 Google 登录”按钮、显示“管理员”的角色标签。")),
    "02/function/": E(
      L("General account logic: what an account holds, roles, ways to sign in, sign-up, passwords, and checking permission.", "账号的通用逻辑：账号有哪些信息、角色、登录方式、注册、密码、检查权限。"),
      L("Pressing “Sign in”: check the password, remember who signed in, note their role.", "点“登录”后：检查密码、记住登录的是谁、记下这个人的角色。")),
    "02/function/account.ts": E(
      L("The parent's own account. The password is always stored encrypted.", "家长本人的账号。密码一律加密保存。"),
      L("user name, email, password (encrypted), avatar, created date.", "用户名、邮箱、密码（加密）、头像、注册时间。")),
    "02/function/family.ts": E(
      L("Family members under the parent's account, usually the children. Other features read them to tailor what they show.", "家长账号下的家庭成员，通常是孩子。其他功能会读这些信息，推送合适的内容。"),
      L("A parent adds a child: nickname “Doudou”, girl, 3–5 years. The recommend feature then shows content for 3–5-year-olds.", "家长添加孩子：昵称“豆豆”，女孩，3–5 岁。推荐功能就会推送适合 3–5 岁孩子的内容。")),
    "02/pages/family.tsx": E(
      L("The “My children” page: add, edit or remove a child.", "“我的孩子”页面：添加、修改、删除孩子信息。"),
      L("After signing up, parents are invited to add their children here; they can skip it.", "注册后会引导家长来这里添加孩子，也可以先跳过。")),
    "02/data/schema.ts": E(
      L("The user tables written as code, with a comment on each column. The only hand-written description of them; people can read the comments directly.", "用户表的代码定义，每列旁边有一句注释。用户表唯一手写的说明，人也能直接看注释读懂。"),
      L("family_members: parent_id, nickname (not the real name), gender, age_group.", "family_members 表：parent_id、nickname（昵称，不是真名）、gender、age_group。")),
    "02/data/migrations/": E(
      L("Work orders for the user tables on the server, made by a tool.", "给服务器上用户表的工单，由工具自动生成。"),
      L("0002_add_interest.sql: add an interest column to family_members.", "0002_add_interest.sql：给 family_members 加一列 interest（兴趣）。")),
    "02/data/access.ts": E(
      L("The only way to read or write user tables. Other features read parents and children through it: fake data on a developer's computer, the real database on staging and production.", "读写用户表的唯一窗口。其他功能读家长和孩子的信息也都通过它：开发人员电脑上读假数据，测试站和主站读服务器上的真实数据库。"),
      L("The recommend feature calls getChildren(parentId): during development it gets “Doudou, girl, 3–5” from mock/; after release, the real children of that parent. A parent only ever gets their own children.", "推荐功能调用 getChildren(家长 id)：开发时拿到 mock/ 里的“豆豆、女、3–5 岁”，上线后拿到这个家长真实的孩子。家长只能拿到自己的孩子。")),
    "02/function/roles.ts": E(
      L("The roles and what each may do. Main and every feature read it.", "有哪些角色，每个角色能做什么。主仓库和各功能都会读它。"),
      L("user: browse and submit; editor: also post items; admin: everything, including the admin pages.", "普通用户：浏览和提交；编辑：还能发布条目；管理员：全部，包括管理后台。")),
    "02/function/signin/": E(
      L("Each way to sign in, one file each. Email and password is required; Google is optional.", "每种登录方式一个文件。邮箱 + 密码是必须的，Google 是可选的。"),
      L("email.ts checks email and password; google.ts handles “Sign in with Google”.", "email.ts 检查邮箱和密码；google.ts 处理“用 Google 登录”。")),
    "02/function/signup.ts": E(
      L("Creating a new account.", "注册新账号。"),
      L("A new user enters email and password; an account is created with the role user.", "新用户填邮箱和密码，系统建好账号，角色默认是普通用户。")),
    "02/function/password.ts": E(
      L("Forgot password and reset password.", "忘记密码、重设密码。"),
      L("The user clicks “Forgot password?”, gets an email with a link, and sets a new password.", "用户点“忘记密码？”，收到一封带链接的邮件，点开设置新密码。")),
    "02/function/api/": E(
      L("The endpoints of this small app.", "这个小 App 的接口。"),
      L("POST /api/login, POST /api/logout, POST /api/signup, GET /api/me, PUT /api/me.", "POST /api/login 登录、POST /api/logout 退出、POST /api/signup 注册、GET /api/me 获取我的资料、PUT /api/me 修改资料。")),
    "02/data/": E(
      L("Tables about users: parents, their children and roles. Only this repo changes them; every feature may read them.", "用户相关的表：家长、孩子、角色。只能在这个仓库里改，所有功能都能读。"),
      L("users (parents), family_members (children), roles.", "users（家长）、family_members（孩子）、roles（角色）。")),
    "02/data/mock/": E(
      L("Fake parents and children made up from schema.ts, at least one user per role. Never real people. Shared with every repo as _shared/mock/login/.", "根据 schema.ts 编出来的假家长和假孩子，每种角色至少一个用户。绝不是真实的人。以 _shared/mock/login/ 的形式共享给所有仓库。"),
      L("users.json: user A, editor B, admin C; family_members.json: user A's child “Doudou, girl, 3–5”.", "users.json 里有普通用户 A、编辑 B、管理员 C；family_members.json 里有用户 A 的孩子“豆豆、女、3–5 岁”。")),
    "02/function/session.ts": E(
      L("Remembers who is signed in, so the user does not have to sign in again on every click.", "记住“现在登录的是谁”，用户不用每点一次都重新登录。"),
      L("User A signs in and opens “My records”; the site knows to show A's records and nobody else's.", "用户 A 登录后点开“我的记录”，网站知道要显示 A 的记录，而不是别人的。")),
    "02/function/guard.ts": E(
      L("Checks whether the current user may open this page or use this endpoint.", "检查当前用户有没有权限打开这个页面、使用这个接口。"),
      L("A regular user tries to open /admin and is turned away, because only admins may.", "普通用户想打开 /admin 管理后台，会被拦下，因为只有管理员可以。")),
    "02/playground/": E(
      L("A small shell that runs login on its own: a simple page frame, the pretend sign-in and the fake data in data/mock/. No main needed. The pretend sign-in is also shared as _shared/mock/login/, so other repos' playgrounds can use it.", "让 login 自己就能跑起来的小外壳：一个简单的页面框、模拟登录，加上 data/mock/ 里的假数据，不需要主仓库。模拟登录也会以 _shared/mock/login/ 的形式共享，其他仓库的 playground 也能用。"),
      L("Run it, pick fake user A, and try signing in, adding a child and signing out, without touching the real site.", "运行它，选假用户 A，就能试登录、添加孩子、退出，完全不碰真实网站。")),
    "02/tests/smoke/": E(
      L("Smoke tests for login.", "登录的冒烟测试。"),
      L("Signed-out visitors cannot open members-only pages; a regular user cannot open the admin pages; a parent sees only their own children.", "没登录的人进不了需要登录的页面；普通用户进不了管理后台；家长只能看到自己的孩子。")),
    "03/<feature-a>/": E(
      L("One feature is one small, standalone product with its own repo. Copied into main, it is again one standalone folder.", "一个功能就是一个独立的小产品，有自己独立的仓库。复制到主仓库后，也是一个独立的文件夹。"),
      L("The list feature is feature-a/ and the map feature is feature-b/: two separate folders, neither inside the other.", "列表功能是 feature-a/，地图功能是 feature-b/，各自一个文件夹，互不嵌套。")),
    "03/README.md": E(
      L("The product description of this feature, in a fixed eight-part layout: what it does, for whom, which pages…", "这个功能的产品说明，按固定的 8 项写：做什么、给谁用、有哪些页面……"),
      L("feature-a/README.md: “Shows a searchable list of items. Users: everyone signed in. Pages: item list, item details…”", "feature-a/README.md：“显示一个可以搜索的条目列表。用户：所有登录用户。页面：条目列表、条目详情……”")),
    "03/pages/": E(
      L("The feature's pages, one file each, built to the place and look in _shared/preview/. A page only admins may see is an ordinary page here; sitemap.ts says who may see it.", "这个功能的页面，一个页面一个文件，按 _shared/preview/ 里的位置和样子来做。只给管理员看的页面也是普通页面，谁能看由 sitemap.ts 决定。"),
      L("list.tsx (item list), detail.tsx (item details), review.tsx (review page, admins only).", "list.tsx（条目列表）、detail.tsx（条目详情）、review.tsx（审核页，只有管理员能看）。")),
    "03/pages/<page>.tsx": E(
      L("One page of this feature. It uses design/ui/ parts and calls function/ for the work.", "这个功能的一个页面，用 design/ui/ 里的零件拼出来，要做的事交给 function/。"),
      L("list.tsx = filter bar + a column of item cards + page buttons.", "list.tsx = 筛选栏 + 一列条目卡片 + 翻页按钮。")),
    "03/design/": E(L("How the feature looks.", "功能的样子。"), L("The colors of the item cards and the cards themselves.", "条目卡片的颜色，以及卡片本身。")),
    "03/design/styles/": E(L("Colors, type and spacing, taken from _shared/preview/.", "颜色、字体、间距，照 _shared/preview/ 来。"), L("Card titles use the 18 px size shown in the preview.", "卡片标题用预览图里的 18 号字。")),
    "03/design/ui/": E(L("The feature's own small parts.", "这个功能自己的小零件。"), L("One item card: picture, title, date, a small tag.", "一张条目卡片：图片、标题、日期、一个小标签。")),
    "03/function/": E(L("What the feature does, one file per job. It never draws anything.", "这个功能做的事，一件事一个文件，不负责显示。"), L("filter.ts filters items by category; favorite.ts saves an item.", "filter.ts 按类别筛选条目；favorite.ts 收藏一个条目。")),
    "03/function/<job>.ts": E(L("One job of the feature.", "这个功能的一件事。"), L("filter.ts: “show only items in the chosen category, newest first”.", "filter.ts：“只显示所选类别的条目，按时间从新到旧”。")),
    "03/function/api/": E(L("The feature's endpoints, one file each.", "这个功能的接口，每个接口一个文件。"), L("GET /api/items returns the list; POST /api/items/123/submit sends a form for item 123.", "GET /api/items 返回条目列表；POST /api/items/123/submit 为第 123 号条目提交表单。")),
    "03/data/": E(
      L("The feature's own tables. Their names start with the feature's name, and only this feature reads or writes them.", "这个功能自己的数据表，表名以功能名开头，只有这个功能读写。"),
      L("feature_a_records (who submitted what), feature_a_favorites (saved items).", "feature_a_records（提交记录表）、feature_a_favorites（收藏表）。")),
    "03/data/schema.ts": E(
      L("This feature's tables written as code: which columns each table has.", "这个功能的数据表用代码写出来：每张表有哪些列。"),
      L("feature_a_records has id, user_id, item_id and created_at.", "feature_a_records 表有 id、user_id、item_id、created_at 四列。")),
    "03/data/migrations/": E(
      L("Work orders for the server database: one file per change to this feature's tables. Made by a tool.", "给服务器数据库的工单：这个功能的表每改一次一个文件。由工具自动生成。"),
      L("0002_add_note.sql: “add a note column to feature_a_records”.", "0002_add_note.sql：“给 feature_a_records 加一列 note（备注）”。")),
    "03/data/access.ts": E(
      L("All reading and writing of this feature's tables goes through this file.", "读写这个功能的表都通过这个文件。"),
      L("Code calls saveRecord(...) to store a form; during development it is saved to fake data.", "代码调用 saveRecord(...) 保存一次提交；开发时存进假数据。")),
    "03/data/mock/": E(
      L("Fake data for this feature's tables.", "这个功能的假数据。"),
      L("feature_a_records.json holds 20 made-up submissions.", "feature_a_records.json 里有 20 条编出来的提交记录。")),
    "03/tests/smoke/": E(L("Smoke tests for this feature.", "这个功能的冒烟测试。"), L("The item list shows up; pressing “Submit” succeeds.", "条目列表能显示出来；点“提交”能成功。")),

    /* 04 app */
    "04/layout.tsx": E(
      L("Puts the site frame (navigation bar and footer) around every page. Written by a script.", "给每个页面套上外框（导航栏和页脚）。由脚本自动生成。"),
      L("A few lines: every page gets the navigation bar on top and the footer at the bottom.", "只有几行：每个页面上面加导航栏，下面加页脚。")),
    "04/<page>/page.tsx": E(
      L("One file per address: which page sketch it uses, which feature goes in each slot, who may enter. A script writes it.", "一个网址一个文件：用哪个版面、每个空位放哪个功能、谁能进。由脚本自动写。"),
      L("app/page.tsx (the home page) = siteframe_vis's home layout + feature A on the left + feature B on the right.", "app/page.tsx（首页）= siteframe_vis 的首页版面 + 左边放功能 A + 右边放功能 B。")),
    "04/api/<feature>/": E(
      L("Where every feature's endpoints start: login first checks whether the user may use it, then the feature's own code runs.", "各功能接口的入口：先由 login 检查用户有没有权限，通过后再交给功能自己的代码。"),
      L("A call to /api/items/… is checked by login, then handed to feature A.", "有人调用 /api/items/…，先由 login 检查权限，通过后交给功能 A 处理。")),
    "05/README.md": E(
      L("Generated list of every feature table: which feature it comes from and which features read it. Look here before stopping or changing a feature.", "自动生成的功能表目录：来自哪个功能、被哪些功能读取。停掉或修改一个功能之前先看这里。"),
      L("feature_a_records: from feature A, read by feature D.", "feature_a_records：来自功能 A，被功能 D 读取。")),
    "05/data/": E(
      L("Every feature's data/, pulled here automatically, one folder per feature. Nobody edits it by hand.", "每个功能的 data/ 自动拉取到这里，一个功能一个文件夹，没有人手动修改。"),
      L("Feature A merges a new column; a few minutes later data/<feature-a>/ has it too.", "功能 A 合并了一个新列，几分钟后 data/<feature-a>/ 里也有了。")),
    "05/data/<feature-a>/": E(
      L("Copy of feature A's data/: its tables, how to read them, and its fake data.", "功能 A 的 data/ 的副本：它的表、读取方法和假数据。"),
      L("Feature D needs feature A's records, so it reads them from here.", "功能 D 要用功能 A 的记录，就从这里读。")),
    "05/data/<feature-a>/schema.ts": E(
      L("Feature A's tables and the comment on every column, copied from feature A.", "功能 A 的表和每一列的注释，从功能 A 复制过来。"),
      L("feature_a_records has id, user_id, item_id and created_at.", "feature_a_records 表有 id、user_id、item_id、created_at 四列。")),
    "05/data/<feature-a>/access.ts": E(
      L("The read functions other features use for feature A's data. Read only: writing stays with feature A.", "其他功能读取功能 A 数据的方法。只能读，写入只能由功能 A 自己做。"),
      L("Feature D calls listRecords() and gets feature A's records.", "功能 D 调用 listRecords()，就拿到功能 A 的记录。")),
    "05/data/<feature-a>/mock/": E(
      L("Feature A's fake data, used by other features during development.", "功能 A 的假数据，其他功能开发时用。"),
      L("feature_a_records.json holds 20 made-up records.", "feature_a_records.json 里有 20 条编出来的记录。")),
    "05/data/<feature-b>/": E(
      L("Copy of feature B's data/, the same structure as feature A's.", "功能 B 的 data/ 的副本，结构和功能 A 的一样。"),
      L("feature_b_favorites: the items each user saved in feature B.", "feature_b_favorites：用户在功能 B 里收藏的条目。")),
    "03/data/collect/": E(
      L("Optional. Scripts that fetch data on a schedule and write it into the server database through access.ts, in the columns schema.ts sets. Two kinds: data collected by AI, and data from public APIs.", "可选。定期抓取数据、按 schema.ts 的列、通过 access.ts 写进服务器数据库的脚本。数据分两种：AI 收集的，和公开 API 提供的。"),
      L("Every day AI collects family activities into feature_a_activities; every hour a weather API fills feature_a_weather.", "每天由 AI 收集亲子活动，写进 feature_a_activities；每小时从天气 API 取一次天气，写进 feature_a_weather。")),
    "03/data/import/": E(
      L("Optional. Scripts that load prepared data into the server database through access.ts, in the columns schema.ts sets. Two kinds: data users made in the feature, and our own shop's data.", "可选。把整理好的数据按 schema.ts 的列、通过 access.ts 导入服务器数据库的脚本。数据分两种：用户在功能里产生的，和自有商城的。"),
      L("Toy-sharing records go into feature_a_toy_shares; our shop's product list goes into feature_a_shop_items.", "玩具共享信息导入 feature_a_toy_shares；自有商城的商品清单导入 feature_a_shop_items。")),
    "03/data/sources.md": E(
      L("One line per table: where its data comes from and whether it may be used publicly.", "每张表一行：数据从哪来、能不能公开使用。"),
      L("feature_a_records: users; feature_a_activities: collected weekly from an outside website, free to use.", "feature_a_records：用户产生；feature_a_activities：每周从外部网站采集，可以公开使用。")),

    /* 06 */
    "06/database/": E(
      L("Connects every repo's access.ts to the server database: production to the real database, staging to the staging database. On release it also runs every repo's migrations/. It stores no data and does not choose between fake and real data; access.ts does that.", "把各仓库的 access.ts 接到服务器数据库：主站接正式数据库，测试站接测试数据库。上线时还负责执行各仓库的 migrations/。它不存数据，也不决定用假数据还是真实数据，那是 access.ts 决定的。"),
      L("After release, feature A calls listRecords(); access.ts reads the records from the production database through database/. On staging the same code reads the fake data in the staging database.", "上线后功能 A 调用 listRecords()，access.ts 经过 database/ 从正式数据库读出记录；同一段代码在测试站读的是测试数据库里的假数据。")),
    "07/sync/": E(L("The scripts that carry things between main and the sub-repos.", "在主仓库和子仓库之间“搬东西”的脚本。"), L("A sub-repo changed → bring it in; the rules changed → send them out.", "子仓库有更新 → 拉进来；规则有更新 → 推出去。")),
    "07/sync/pull.ts": E(
      L("Brings every sub-repo's newest content into main.", "把各子仓库的最新内容拉进主仓库。"),
      L("A change is merged in <app>-login; pull.ts copies the new login/ into main.", "<app>-login 合并了改动，pull.ts 把新的 login/ 复制进主仓库。")),
    "07/sync/generate-app.ts": E(
      L("Builds app/ from the page map (pages/sitemap.ts): for each address, which small app's page goes where, and who may see it.", "根据页面地图（pages/sitemap.ts）自动生成 app/：每个网址放哪个小 App 的哪个页面、谁能看。"),
      L("siteframe_vis adds a page to sitemap.ts; generate-app.ts adds it to app/.", "siteframe_vis 在 sitemap.ts 里加了一个页面，generate-app.ts 就会在 app/ 里生成它。")),
    "07/sync/generate-data.ts": E(
      L("Builds docs/data.md from the schema.ts of login and every feature, so the table list always matches the real tables.", "根据 login 和各功能的 schema.ts 生成 docs/data.md，让表的目录永远和真实的表对得上。"),
      L("Feature A adds a column to schema.ts; after the next sync, data.md shows the new column.", "功能 A 在 schema.ts 里加了一列，下次同步后 data.md 里就多了这一列。")),
    "07/sync/gather-data.ts": E(
      L("Copies a feature's data/ into <app>-feature-data whenever that feature merges a change.", "某个功能一合并改动，就把它的 data/ 复制进 <app>-feature-data。"),
      L("Feature A adds a column; a few minutes later <app>-feature-data/data/<feature-a>/ has it, and push-shared.ts sends the new fake data to every repo.", "功能 A 加了一列，几分钟后 <app>-feature-data/data/<feature-a>/ 里也有了，再由 push-shared.ts 把新的假数据发到每个仓库。")),
    "07/sync/push-shared.ts": E(
      L("Puts together each sub-repo's _shared/ folder and sends it out.", "整理好每个子仓库的 _shared/ 文件夹，发给它们。"),
      L("RULES.md changes; push-shared.ts puts the new rules into every sub-repo's _shared/RULES.md.", "RULES.md 一改，push-shared.ts 就把新规则放进所有子仓库的 _shared/RULES.md。")),
    "07/scripts/": E(L("Scripts that run on the server.", "在服务器上运行的脚本。"), L("Deploying, backing up, filling the staging database.", "部署、备份、填充测试数据库。")),
    "07/scripts/deploy.sh": E(
      L("Releases the site in one go: backs up first, then updates the site; if anything fails, it goes back to the last version.", "一键上线：先备份，再更新网站；出错就自动退回上一版。"),
      L("Every Friday the production release runs this.", "每周五主站更新时，跑的就是它。")),
    "07/scripts/migrate.ts": E(
      L("Adds the new columns from every migrations/ folder to the real database, in order.", "按顺序把各处 migrations/ 里新加的列，真正加到数据库里。"),
      L("<app>-login added a phone column; on release, migrate.ts adds it to the real database.", "<app>-login 加了“电话”一列，上线时 migrate.ts 把这一列真正加到数据库里。")),
    "07/scripts/fill-staging.ts": E(L("Fills the staging database with the fake data from _shared/mock/, so staging never holds real data.", "用 _shared/mock/ 的假数据填充测试数据库，测试站上永远没有真实数据。"), L("After a new column is added, it refills staging so the fake data has the new column too.", "加了新列以后重新填充一次，测试站的假数据里也就有了这一列。")),
    "07/scripts/backup.sh": E(L("Backs up the real database every night and keeps three copies.", "每晚备份正式数据库，只留三份。"), L("Three copies at any time: one under 1 day old, one under 3 days, one under 7 days. If data goes wrong, go back a day, a few days or a week.", "任何时候都有三份：1 天内、3 天内、7 天内各一份。数据出问题时，可以退回到一天前、几天前或一周前。")),
    "07/.github/workflows/": E(L("Automatic jobs on GitHub: they run by themselves when their moment comes.", "GitHub 上的“自动任务”：条件一到就自己运行，不用人动手。"), L("Someone merges a change → sync runs → staging is deployed.", "有人合并了改动 → 自动同步 → 自动部署测试站。")),
    "07/.github/workflows/sync.yml": E(
      L("As soon as a sub-repo merges a change, pulls it into main and updates staging.", "子仓库一合并改动，就自动拉进主仓库，并更新测试站。"),
      L("A change in <app>-login is merged at 10:00; by 10:05 staging has it.", "<app>-login 10:00 合并了改动，10:05 测试站就更新了。")),
    "07/.github/workflows/push-shared.yml": E(L("When shared content changes, send it to every sub-repo's _shared/.", "共享内容一变，就自动推到所有子仓库的 _shared/。"), L("home.html is updated in <app>-siteframe_vis; every repo's _shared/preview/home.html updates by itself.", "<app>-siteframe_vis 更新了 home.html，所有仓库的 _shared/preview/home.html 自动更新。")),
    "07/.github/workflows/check.yml": E(L("Automatic checks: does the code build, do the smoke tests pass?", "自动检查：代码能不能打包成功、冒烟测试能不能通过。"), L("Someone deletes a file by mistake and the build breaks; this turns red.", "有人不小心删了一个文件导致报错，这里就会变红。")),
    "07/.github/workflows/notify.yml": E(L("When a check fails, opens an Issue (a to-do note) in the sub-repo at fault, so the right person hears about it.", "检查失败时，自动在出问题的子仓库开一个 Issue（问题单），通知对应的人。"), L("Feature A's test fails → an Issue “smoke test failed” appears in feature A's repo.", "功能 A 的测试没通过 → 功能 A 的仓库里自动出现一条“测试失败”的 Issue。")),
    "07/.github/workflows/deploy-staging.yml": E(L("Deploys the staging site automatically, runs the new migrations/ on the staging database and refills it with fake data.", "自动部署测试站，在测试数据库上执行新的 migrations/，再重新填充假数据。"), L("A few minutes after main updates, staging runs the newest version and developers can check it there.", "主仓库一更新，几分钟后测试站就是最新版本，开发者可以上去检查。")),
    "07/.github/workflows/deploy-prod.yml": E(
      L("Releases production automatically every Friday.", "每周五自动更新主站。"),
      L("Everything merged this week goes live to real users on Friday.", "本周合并的所有改动，周五自动上线给真实用户。")),
    g00: E(L("The first files everyone reads: what the project is, its rules, and the detailed notes.", "所有人最先读的文件：项目是什么、规则是什么，以及更详细的技术文档。"),
      L("A new developer joins: they read README to see the big picture, then RULES to know what they may and may not do.", "新开发者加入：先读 README 了解全貌，再读 RULES 知道哪些能做、哪些不能做。")),
    g01: E(
      L("The site frame: which pages exist, how each page is split into parts, and the navigation bar and footer.", "网站的外框：有哪些页面、每页分成哪几块，以及导航栏和页脚。"),
      L("The home page has two parts: feature A on the left, feature B on the right.", "首页分左右两块：左边放功能 A，右边放功能 B。")),
    g02: E(
      L("Signing in, users and roles, and checking who may open what.", "登录、用户和角色，以及检查谁能打开哪些页面。"),
      L("User A signs in with Google and is a regular user: they can submit forms but cannot open the admin pages.", "用户 A 用 Google 登录，是普通用户：可以提交表单，但打不开管理后台。")),
    g03: E(
      L("One feature: a small app with its own repo, side by side with the others in main.", "一个功能：一个独立的小 App，有自己的仓库，在主仓库里和其他功能并排放着。"),
      L("A recommend feature (feature-recommend) reads each child's age group and gender through login's access.ts, and decides what to show the parent. It can read them but never change them.", "比如推荐功能 feature-recommend：通过 login 的 access.ts 读取孩子的年龄段和性别，决定给家长推送什么内容。它只能读，不能改。")),
    g04: E(
      L("The site's list of web addresses, written by a script: for each address, which frame, which features and who may open it. Never edited by hand.", "网站的网址清单，由脚本自动生成：每个网址用哪个外框、放哪些功能、谁能打开。不用手改。"),
      L("The home page address = the frame + feature A on the left + feature B on the right.", "首页这个网址 = 外框 + 左边功能 A + 右边功能 B。")),
    g05: E(
      L("Every feature's tables, gathered automatically. Features read each other's data here, read-only.", "所有功能的数据表，自动汇总在这里。功能之间通过这里只读地使用彼此的数据。"),
      L("Feature D needs the records of features A and B, and reads both here.", "功能 D 要用功能 A 和功能 B 的记录，就在这里读。")),
    g06: E(L("The connection to the server database. Only main has it.", "连接服务器数据库的部分，只有主仓库有。"),
      L("On staging and production, every access.ts reaches the server database through database/.", "在测试站和主站，各处的 access.ts 都通过 database/ 连到服务器数据库。")),
    g07: E(
      L("Scripts and automatic tasks: bring sub-repo changes into main, publish the site, back up the database, run checks.", "脚本和自动任务：把子仓库的更新拉进主仓库、发布网站、备份数据库、自动检查。"),
      L("A change is merged at 10:00 → main pulls it in → staging updates → the developer checks it and updates the work log on the portal → Friday it goes live.", "10:00 合并改动 → 主仓库拉取 → 测试站更新 → 开发者检查后在 portal 更新工作日志 → 周五上线。")),
    "*:playground/": E(
      L("A small shell that runs this repo on its own: pretend sign-in plus fake data, no main needed. Claude and the automatic tests use it.", "让这个仓库自己就能跑起来的小外壳：模拟登录 + 假数据，不需要主仓库。Claude 开发和自动测试都用它。"),
      L("Whoever builds feature A runs it, signs in as fake user A, and sees the list filled with fake items, all without touching the real site.", "做功能 A 的人运行它，以假用户 A 的身份登录，就能看到填满假条目的列表，完全不碰真实网站。")),
    "*:.github/workflows/check.yml": E(
      L("This repo's own automatic check: every PR is built and the smoke tests are run on fake data.", "这个仓库自己的自动检查：每次提 PR，都会自动打包代码，并用假数据跑冒烟测试。"),
      L("A change makes a test fail; the PR shows a red cross before anyone merges it.", "某次改动让测试没通过，PR 上会出现红叉，合并之前就能发现。")),
  };
})();
