/* Plain-language explanations with an example for every line of the map.
   Lookup order: "<group>/<path>", then "<group>:<name>", then "*:<name>".
   Examples use Growplora, a kids' activity app, so they connect to each other. */
(function () {
  const L = (en, zh) => ({ en, zh });
  const E = (say, eg) => ({ say, eg });
  window.HB.EXPLAIN = {
    root: E(
      L("The assembly line of the whole site. Every team builds its part in its own repo; main puts the parts together into the full site and publishes it.",
        "整个网站的“总装车间”。各团队在自己的仓库里做各自的部分，主仓库把它们拼成完整的网站，再发布出去。"),
      L("Growplora's main repo is growplora-main. A few minutes after anyone merges a change in a sub-repo, the new version shows up here on its own.",
        "Growplora 的主仓库叫 growplora-main。任何一个子仓库合并改动后，几分钟内，最新内容就会自动出现在这里。")),

    /* 00 project docs */
    "00/README.md": E(
      L("The front page of the project. Anyone new reads this first.", "项目的“首页说明”，第一次接触项目的人先读它。"),
      L("Four parts: one line on what the app is and who it is for, with the site, staging and handbook links; the teams and features; how to take part (PR in your sub-repo → smoke tests pass → the sub-repo manager merges into main → main pulls it in, staging updates → check it, email a note → Friday the site updates).", "四部分：一句话说明做什么、给谁用，附主站、测试站和手册网址；团队与功能介绍；怎么参与（在子仓库提 PR → 通过冒烟测试 → 子仓库 manager 合并到 main → 主仓库自动拉取、测试站更新 → 检查后发邮件说明 → 周五主站更新）。")),
    "00/RULES.md": E(
      L("The project's rule list. Everyone follows it.", "全项目的规矩清单，所有人都要遵守。"),
      L("For example: “change only your own repo” and “undo a change only with git revert on your own commit”. A copy lands in every sub-repo's _shared/.", "比如“只改自己的仓库”“撤销改动只用 git revert 撤销自己的那一次提交”。它会自动复制到每个子仓库的 _shared/ 里。")),
    "*:AI_README.md": E(
      L("The whole project explained for AI: which repos exist, what each folder of main is, the data rules and the main rules. Every Claude reads it before working.", "写给 AI 的项目全貌：有哪些仓库、主仓库每个文件夹是什么、数据怎么分、最重要的规则。每个 Claude 干活前先读它。"),
      L("A Claude working in <app>-login reads _shared/AI_README.md and knows at once that app/ is generated in main and that it must not touch other features.", "在 <app>-login 里干活的 Claude 读了 _shared/AI_README.md，马上就知道 app/ 是主仓库生成的、不能碰其他功能。")),
    "00/CLAUDE.md": E(
      L("Instructions for Claude working in main: what it may change here, what it must not touch, and the commands to run.", "给在主仓库里干活的 Claude：这里能改什么、不能动什么、常用命令。"),
      L("It says things like “read AI_README and RULES first; app/ is generated, change sync/generate.ts instead”.", "里面会写“先读 AI_README 和 RULES；app/ 是脚本生成的，要改就改 sync/generate.ts”。")),
    "00/docs/": E(
      L("More detailed technical notes, kept together in one folder.", "更详细的技术文档，放在一个文件夹里。"),
      L("To find “which tables does the project have?” or “how do we deploy?”, look here.", "想查“项目里一共有哪些数据表”或“服务器怎么部署”，就来这里找。")),
    "00/docs/data.md": E(
      L("A list of every table in the project, put together by a script. Nobody writes it by hand.", "全项目所有数据表的总目录，由脚本自动汇总，不用手写。"),
      L("One line per table: users (login), organizations (preloaded), activities_signups (the sign-up feature's own)…", "每张表一行：用户表（login 管）、机构表（预装数据）、活动报名表（报名功能自己的）……")),
    "00/docs/api.md": E(
      L("A list of every endpoint. An endpoint is an address the page uses to ask the server for data or to send data to it.", "全项目所有“接口”的清单。接口就是页面向服务器要数据、或者把数据交给服务器的地址。"),
      L("“GET /api/activities: list activities, anyone may call it”; “POST /api/signup: sign up for an activity, sign-in needed”.", "比如“GET /api/activities：获取活动列表，谁都能调用”；“POST /api/signup：提交报名，需要登录”。")),
    "00/docs/ops.md": E(
      L("Notes on running the server: where it is, how to release, how to roll back, where backups are.", "运维笔记：服务器在哪、怎么上线、出问题怎么退回、备份放在哪。"),
      L("“Server at x.x.x.x; roll back with …; database backed up nightly at 2 a.m., last 14 kept.”", "比如“服务器地址 x.x.x.x；回滚命令是 ……；数据库每晚 2 点备份，保留 14 份”。")),

    /* _shared/ in every sub-repo */
    "*:_shared/": E(
      L("The shared cupboard inside each sub-repo, filled by main: project intro, rules, the page templates, notes and fake data for the preloaded data. Use it; never change it.", "每个子仓库里的“公共资料柜”，由主仓库自动放进来：项目说明、规则、页面样板、预装数据说明和假数据等。只能看和用，不能改。"),
      L("A developer who wants to know “which slots does the home page have?” opens _shared/html-layout/home.html. To test with fake users, they use the data in _shared/core-mock/.", "想知道“首页有哪几个空位”，打开 _shared/html-layout/home.html 就行；要用假用户测试，直接用 _shared/core-mock/ 里的数据。")),

    /* names that mean the same everywhere */
    "*:CLAUDE.md": E(
      L("Instructions for the AI assistant: what to read before starting, and what is special about this repo.", "写给 AI 助手的说明：开工前先读哪些文件，这个仓库有什么特别要注意的。"),
      L("login's CLAUDE.md says “read _shared/RULES.md first; never put a password in the code”.", "比如 login 的 CLAUDE.md 会写“先读 _shared/RULES.md；密码永远不能写进代码”。")),
    "*:tables.md": E(
      L("Plain-words notes on each table: what it stores and what each column means. Written for people.", "数据表的文字说明：每张表存什么、每一列是什么意思。写给人看的。"),
      L("“users: one row per registered person. Columns: id, email, role, created_at (sign-up date).”", "“users 表：每个注册用户一行。列：id（编号）、email（邮箱）、role（角色）、created_at（注册时间）。”")),
    "*:schema.ts": E(
      L("The same tables written as code: the header row the program uses to build each table.", "同样的表用代码写出来的“表头”，程序靠它建表。"),
      L("users has four columns, id, email, role and created_at, and no two users may share an email.", "users 表有 id、email、role、created_at 四列，邮箱不能重复。")),
    "*:migrations/": E(
      L("The change log of the table headers: one file per change, run in order. A tool writes them; nobody edits them.", "表头的修改记录：一次修改一个文件，按顺序执行。工具自动生成，不手写。"),
      L("0003_add_phone.sql: “add a phone column to users; it may be empty”.", "0003_add_phone.sql：“给 users 表加一列 phone（电话），可以为空”。")),
    "*:access.ts": E(
      L("The only window onto these tables. All code gets data through it and never touches the database directly.", "读写这些表的“唯一窗口”。所有代码都通过它拿数据，不直接碰数据库。"),
      L("Code calls getUser(42) and gets user 42. During development that answer comes from fake data; on the live site it comes from the real database. The calling code never changes.", "代码调用 getUser(42) 就拿到 42 号用户。开发时答案来自假数据，上线后来自真实数据库，调用它的代码一行不改。")),
    "*:mock/": E(
      L("Fake data that stands in for real data during development and testing.", "假数据，开发和测试时用来代替真实数据。"),
      L("users.json holds five made-up people: parent Wang, the organization “Sunny Art”, an admin…", "users.json 里写着 5 个编出来的人：家长小王、机构“阳光美术”、管理员……")),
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
    "01/sitemap.ts": E(
      L("The site's seating plan: which pages exist, how many slots each has, and which feature sits in each slot. Main builds app/ from it.", "网站的“座位表”：有哪些页面，每页有几个空位，每个空位坐哪个功能。主仓库靠它生成网站目录 app/。"),
      L("The home page / has two slots: the activity map on the left, “this week's picks” on the right.", "首页 / 有两个空位：左边放“活动地图”，右边放“本周推荐”。")),
    "01/tokens/": E(
      L("The basic style values of the site frame, all in one place: colors, type, spacing. Change one value and the whole frame follows.", "网站外框的基础样式值，集中放在一起：颜色、字体、间距。改一处，整个外框都跟着变。"),
      L("Changing the main color from green to blue is one line in colors.ts; the navigation bar and footer both change.", "把主色从绿色改成蓝色，只改 colors.ts 一行，导航栏和页脚就都变了。")),
    "01/tokens/colors.ts": E(L("Every color the frame uses.", "外框用到的所有颜色。"), L("Main green #2E7D32, background white #FFFFFF, error red #D32F2F.", "主色 #2E7D32、背景色 #FFFFFF、错误提示红色 #D32F2F。")),
    "01/tokens/typography.ts": E(L("The fonts and text sizes of the frame.", "外框用到的字体和字号。"), L("Headings 24 px bold, body text 16 px regular.", "标题用 24 号粗体，正文用 16 号常规体。")),
    "01/tokens/spacing.ts": E(L("Gaps between things, and how round the corners are.", "元素之间的距离和圆角的大小。"), L("16 px between cards; buttons with 8 px rounded corners.", "卡片之间隔 16 像素，按钮圆角 8 像素。")),
    "01/components/": E(L("Small parts that the frame itself uses.", "外框自己用的小零件。"), L("The menu in the top bar, the “are you sure you want to sign out?” box, the “saved” message.", "顶部导航里的菜单、“确定退出登录吗？”的确认框、“已保存”提示条。")),
    "01/layout/": E(
      L("The real code of the frame and the page layouts: the shell around every page (navigation bar, footer, side bar) and each page's slots, built to match the html-layout/ templates.", "外框和页面布局的正式代码：每个页面都套着的“外壳”（导航栏、页脚、侧边栏），以及每页的空位，照着 html-layout/ 的样板写。"),
      L("Whichever page you open, the Growplora logo and menu are at the top and the contact details at the bottom. Those live here.", "不管打开哪一页，最上面都有 Growplora 的 Logo 和菜单，最下面都有联系方式——这些都在这里。")),
    "01/html-layout/": E(
      L("Page templates as plain HTML files, one per page. Made with Claude, so everyone can see roughly what the finished site will look like before building their part. They are sent to every repo's _shared/html-layout/.", "每个页面一个 HTML 样板文件。用 Claude 做出来，让大家在动手之前就能看到网站最后大概的样子。它会推送到所有子仓库的 _shared/html-layout/。"),
      L("home.html shows the Growplora home page: a banner at the top, and below it a grey box labelled “home.left · activity map” beside one labelled “home.right · this week's picks”. The activity-map developer opens it and sees exactly how much room their feature gets.", "home.html 是 Growplora 首页的样板：上面一条横幅，下面左边一个灰框写着“home.left · 活动地图”，右边一个写着“home.right · 本周推荐”。做活动地图的开发打开它，就知道自己的功能占多大地方、旁边是什么。")),
    "01/assets/": E(L("Pictures and other files the frame uses.", "外框用到的图片类素材。"), L("The logo, the small icon in the browser tab, the drawing shown when a list is empty.", "Logo 图片、浏览器标签上的小图标、列表为空时显示的插画。")),

    /* 02 login */
    "02/README.md": E(
      L("The login description: which ways to sign in, which roles exist, what each role may do.", "登录模块的说明：支持哪些登录方式、有哪些角色、每个角色能做什么。"),
      L("Sign in with email or Google; roles are parent, organizer and admin; only admins reach the admin pages.", "支持邮箱和 Google 登录；角色有家长、机构、管理员；只有管理员能进后台。")),
    "02/design/": E(L("The sign-in screens, only how they look.", "登录相关的界面，只负责“长什么样”。"), L("The sign-in page, the sign-up page, the account settings page.", "登录页、注册页、账号设置页。")),
    "02/design/ui/": E(L("Small parts on the sign-in screens.", "登录界面上的小零件。"), L("The “Sign in with Google” button, the invite-code box, the small “admin” tag.", "“用 Google 登录”按钮、邀请码输入框、显示“管理员”的角色小标签。")),
    "02/design/views/": E(L("Whole sign-in screens, built from the small parts.", "完整的登录页面，由小零件拼成。"), L("Sign-in page = logo + email box + password box + “Sign in” button.", "登录页 = Logo + 邮箱输入框 + 密码输入框 + “登录”按钮。")),
    "02/function/": E(L("What happens when someone signs in, not what it looks like.", "登录背后的逻辑，只负责“怎么做”。"), L("After “Sign in” is pressed: check the password, hand out a pass, note the person's role.", "用户点“登录”后：检查密码对不对、发一张通行证、记下这个人的角色。")),
    "02/function/providers/": E(L("Each way of signing in, one file each.", "各种登录方式，每种一个文件。"), L("email.ts handles email and password; google.ts handles “Sign in with Google”.", "email.ts 处理邮箱加密码登录，google.ts 处理“用 Google 账号登录”。")),
    "02/function/session.ts": E(
      L("The sign-in pass. After signing in, the person gets a pass, and from then on the site knows who they are on every click.", "登录凭证。用户登录后拿到一张“通行证”，之后每次点击网站都能认出“这是谁”。"),
      L("Parent Wang signs in and opens “My sign-ups”; the pass tells the site to show Wang's sign-ups and nobody else's.", "家长小王登录后点开“我的报名”，网站靠这张通行证知道要显示小王的报名，而不是别人的。")),
    "02/function/roles.ts": E(L("The list of roles: what kinds of people use the app.", "角色的定义：有哪几种身份。"), L("parent, organizer (the group running an activity), admin.", "parent（家长）、organizer（活动机构）、admin（管理员）。")),
    "02/function/guard.ts": E(
      L("The gatekeeper. It stands in front of every page and endpoint and checks whether the current person may go in.", "“门卫”。每个页面、每个接口前面都有它，检查当前用户有没有资格进去。"),
      L("A parent tries to open /admin; the gatekeeper sees the role is parent and turns them away.", "家长想打开 /admin 管理后台，门卫一看角色是 parent，直接拦下来。")),
    "02/function/api/": E(L("The sign-in endpoints: sign in, sign out, read and change your profile.", "登录相关的接口：登录、退出、读写个人资料。"), L("POST /api/login signs in; GET /api/me answers “who am I”; PUT /api/me changes your nickname.", "POST /api/login 登录；GET /api/me 获取“我是谁”；PUT /api/me 修改昵称。")),
    "02/data/": E(L("Tables about people. Only this repo changes them.", "和“人”有关的数据表，只能在这个仓库里改。"), L("users, roles, profiles, invite codes.", "用户表、角色表、个人资料表、邀请码表。")),
    "02/mock/": E(
      L("Pretend sign-in: during development, become any fake person with one click instead of really signing up.", "模拟登录：开发时不用真的注册登录，一键切换成某个假用户。"),
      L("To see what a parent sees, pick “sign in as parent Wang”.", "想看“家长看到的页面”，选“以家长小王身份登录”就行。")),
    "02/tests/smoke/": E(L("Smoke tests for login.", "登录的冒烟测试。"), L("Someone not signed in cannot open a members-only page; a parent cannot open the admin pages.", "没登录的人进不了需要登录的页面；家长进不了管理后台。")),

    /* 03 one feature */
    "03/<feature-a>/": E(
      L("One feature is one small, standalone product with its own repo. Copied into main, it is again one standalone folder.", "一个功能就是一个独立的小产品，有自己独立的仓库。复制到主仓库后，也是一个独立的文件夹。"),
      L("In Growplora, the activity list is activities/ and the activity map is map/: two separate folders, neither inside the other.", "在 Growplora 里，“活动列表”是 activities/，“活动地图”是 map/，各自一个文件夹，互不嵌套。")),
    "03/README.md": E(
      L("The product description of this feature, in a fixed eight-part layout: what it does, for whom, which pages…", "这个功能的产品说明，按固定的 8 项写：做什么、给谁用、有哪些页面……"),
      L("activities/README.md: “Helps parents find activities for their children nearby. Users: parents. Pages: activity list, activity details…”", "activities/README.md：“帮家长找到附近适合孩子的活动。用户：家长。页面：活动列表、活动详情……”")),
    "03/feature.config.ts": E(
      L("The feature's sign-up form for main: which pages and endpoints it has, which roles may use it, which slot it goes in.", "功能交给主仓库的“报名表”：我有哪些页面、哪些接口、哪些角色能用、要放进哪个空位。"),
      L("Activity list: page /activities; goes into the home slot home.left; parents and organizers may see it.", "活动列表：页面 /activities；放进首页空位 home.left；家长和机构都能看。")),
    "03/design/": E(L("How the feature looks, designed in this repo. Only display.", "功能的界面和视觉，在这个仓库里自己设计，只负责显示。"), L("The activity cards, the filter bar, the activity details page.", "活动卡片、筛选栏、活动详情页的样子。")),
    "03/design/ui/": E(L("The feature's own small parts.", "这个功能自己的小零件。"), L("One activity card: cover picture, activity name, time, an age-range tag.", "一张活动卡片：封面图、活动名、时间、适合年龄的小标签。")),
    "03/design/views/": E(L("The feature's whole screens, filling the slot siteframe_vis left for it.", "这个功能的完整画面，填进 siteframe_vis 留的空位。"), L("The activity list page = filter bar + a column of activity cards + page buttons.", "“活动列表”整页 = 筛选栏 + 一列活动卡片 + 翻页按钮。")),
    "03/design/styles.ts": E(L("The feature's own colors and type, not bound by the frame.", "这个功能自己的配色和字体，不受外框限制。"), L("The activity list uses warm orange as its accent and 18 px card titles.", "活动列表用暖橙色做强调色，卡片标题用 18 号字。")),
    "03/function/": E(L("The feature's logic: what happens, not what it looks like.", "功能的逻辑，只负责“怎么做”。"), L("Filter activities by age, sort them by distance, submit a sign-up.", "按年龄筛选活动、按距离排序、提交报名。")),
    "03/function/logic/": E(L("Pure rules and sums. Touches neither the screen nor the database.", "纯粹的规则和计算，不碰界面，也不碰数据库。"), L("“A 5-year-old only sees activities for ages 4–6”; “sort from nearest to farthest from home”.", "“5 岁孩子只显示适合 4–6 岁的活动”；“按离家距离从近到远排序”。")),
    "03/function/state/": E(
      L("The go-between: fetch the data, hand it to logic, pass the result to design to show.", "中间人：去拿数据 → 交给 logic 计算 → 把结果交给 design 显示。"),
      L("A parent changes the filter → state fetches activities again → logic filters and sorts → the list refreshes.", "家长改了筛选条件 → state 重新取活动 → logic 过滤排序 → 列表刷新。")),
    "03/function/api/": E(L("The feature's endpoints, one file each.", "这个功能的接口，每个接口一个文件。"), L("GET /api/activities returns the list; POST /api/activities/123/signup signs up for activity 123.", "GET /api/activities 返回活动列表；POST /api/activities/123/signup 报名第 123 号活动。")),
    "03/admin/": E(
      L("The feature's own management pages for admins. Main gathers every feature's admin pages into one admin area.", "这个功能自己的管理页面，给管理员用。主仓库会把各功能的管理页汇集到后台。"),
      L("Activity management: approve activities that organizers post, take down ones that are over.", "活动管理页：审核机构新发布的活动、下架已经结束的活动。")),
    "03/data/": E(
      L("The feature's own tables. Their names start with the feature's name, and only this feature reads or writes them.", "这个功能自己的数据表，表名以功能名开头，只有这个功能读写。"),
      L("activities_signups (who signed up for what), activities_favorites (saved activities).", "activities_signups（活动报名表）、activities_favorites（收藏表）。")),
    "03/tests/smoke/": E(L("Smoke tests for this feature.", "这个功能的冒烟测试。"), L("The activity list shows up; pressing “Sign up” succeeds.", "活动列表能显示出来；点“报名”能成功提交。")),

    /* 04 app */
    "04/layout.tsx": E(L("The outermost shell of the site: it wraps every page in the siteframe_vis frame.", "网站最外层的壳，用 siteframe_vis 做的外框把所有页面包起来。"), L("A few lines: put siteframe_vis's navigation bar and footer around every page.", "只有几行：用 siteframe_vis 的导航栏和页脚把每个页面包起来。")),
    "04/<page>/page.tsx": E(
      L("One file per address: which page sketch it uses, which feature goes in each slot, who may enter. A script writes it.", "一个网址一个文件：用哪个版面、每个空位放哪个功能、谁能进。由脚本自动写。"),
      L("app/page.tsx (the home page) = siteframe_vis's home sketch + the activity map on the left + this week's picks on the right.", "app/page.tsx（首页）= siteframe_vis 的首页版面 + 左边放活动地图 + 右边放本周推荐。")),
    "04/admin/": E(L("The door to the admin area, gathering every feature's admin pages.", "管理后台的入口，把各功能自带的管理页面汇集到一起。"), L("Under /admin: tabs for activities, organizations and users, each from a different feature.", "/admin 下有“活动管理”“机构管理”“用户管理”几个标签，分别来自不同的功能。")),
    "04/api/<feature>/": E(
      L("The front door of each feature's endpoints: the gatekeeper checks first, then the request goes to the feature's own code.", "各功能接口的总入口：先由门卫检查身份，通过后再交给功能自己的代码。"),
      L("A call to /api/activities/… is checked by login's gatekeeper, then handed to the activities feature's api/.", "有人调用 /api/activities/…，先由 login 的门卫检查身份，通过后交给 activities 功能的 api/ 处理。")),

    /* 05 data */
    "05/README.md": E(
      L("The preloaded data's description: which tables exist and which features read them.", "预装数据的说明：有哪些表、被哪些功能读取。"),
      L("organizations: read by the activity list and the activity map.", "organizations（机构表）：被“活动列表”和“活动地图”读取。")),
    "05/tests/smoke/": E(L("Smoke tests for the preloaded data.", "预装数据的冒烟测试。"), L("Every table in schema.ts has notes in tables.md and fake data in mock/.", "schema.ts 里的每张表，在 tables.md 里都有说明，在 mock/ 里都有假数据。")),

    /* 06 */
    "06/external/": E(L("Code that talks to outside services, one file per service.", "和外部服务打交道的代码，每个服务一个文件。"), L("maps.ts asks a map service for distances; email.ts sends sign-up confirmations; storage.ts keeps activity cover pictures.", "maps.ts 调用地图服务算距离；email.ts 发报名确认邮件；storage.ts 存活动封面图。")),
    "06/database/": E(
      L("The plug to the real database. Features use fake data during development; on the live site, this connects them to the real database on the server.", "连接真实数据库的“转接头”。开发时各功能用假数据，上线后靠它接到服务器上的真实数据库。"),
      L("Staging plugs into the daily copy of the database, production into the real one, and no feature changes a line of code.", "测试站接的是每天复制的数据库副本，主站接的是正式数据库，各功能代码一行不改。")),
    "06/.env.example": E(
      L("A blank form listing every secret key: which keys are needed and what each is for, without the real values.", "密钥清单的“空白表格”：列出需要哪些密钥、每个做什么用，但不写真实的值。"),
      L("MAP_API_KEY= (key for the map service), DATABASE_URL= (where the database is). The real values live only on the server and in GitHub Secrets.", "MAP_API_KEY=（地图服务的密钥）、DATABASE_URL=（数据库地址）。真实的值只存在服务器和 GitHub Secrets 里。")),

    /* 07 */
    "07/sync/": E(L("The scripts that carry things between main and the sub-repos.", "在主仓库和子仓库之间“搬东西”的脚本。"), L("A sub-repo changed → bring it in; the rules changed → send them out.", "子仓库有更新 → 拉进来；规则有更新 → 推出去。")),
    "07/sync/pull.ts": E(L("Upstream: bring every sub-repo's newest content into main.", "上行：把各子仓库的最新内容拉进主仓库。"), L("Someone just changed the sign-in page in <app>-login; pull.ts copies the new login/ into main.", "<app>-login 刚改了登录页，pull.ts 把新的 login/ 复制进主仓库。")),
    "07/sync/generate.ts": E(
      L("Writes app/ from the seating plan (sitemap.ts) and every feature's sign-up form (feature.config.ts).", "根据座位表（sitemap.ts）和各功能的报名表（feature.config.ts）自动写出 app/。"),
      L("A new activity map feature fills in its form; generate.ts adds its page to app/.", "新加的“活动地图”功能填好报名表后，generate.ts 就会在 app/ 里生成它的页面。")),
    "07/sync/push-shared.ts": E(
      L("Downstream: builds every sub-repo's _shared/ and sends it over.", "下行：给每个子仓库生成 _shared/ 并推过去。"),
      L("When RULES.md changes; push-shared.ts puts the new rules into every sub-repo's _shared/RULES.md.", "RULES.md 一改，push-shared.ts 会把新规则放进所有子仓库的 _shared/RULES.md。")),
    "07/scripts/": E(L("Scripts that run on the server.", "在服务器上运行的脚本。"), L("Deploying, backing up, copying the database every day.", "部署、备份、每天复制数据库。")),
    "07/scripts/deploy.sh": E(
      L("One-step release: back up → update the code → update the table headers → build → restart → check the site opens. If any step fails, it goes back to the previous version.", "一键上线：先备份 → 更新代码 → 改表头 → 打包 → 重启 → 检查网站能不能打开；任何一步失败就自动退回上一版。"),
      L("This is what runs when production updates on Friday.", "每周五主站更新时，跑的就是它。")),
    "07/scripts/migrate.ts": E(L("Runs every change in the migrations/ folders, in order.", "按顺序执行各处 migrations/ 里的表头修改。"), L("<app>-login added a phone column; on deploy, migrate.ts adds it to the real database.", "<app>-login 加了“电话”一列，部署时 migrate.ts 把这一列真正加到数据库里。")),
    "07/scripts/copy-to-staging.sh": E(L("Every day, copies the real database for the staging site, replacing yesterday's copy.", "每天把正式数据库复制一份给测试站，覆盖前一天的副本。"), L("It runs at 3 a.m., so staging shows real data up to yesterday.", "每天凌晨 3 点执行，测试站上看到的就是截至昨天的真实数据。")),
    "07/scripts/collect/": E(L("Programs that gather data on their own (optional).", "自动采集数据的程序（可选）。"), L("Every week Growplora fetches new activities from partner organizations' websites and adds them to the activity table.", "Growplora 每周自动从合作机构的网站抓取新活动，写进活动表。")),
    "07/scripts/backup.sh": E(L("Backs up the real database.", "备份正式数据库。"), L("A backup before every production release; the last 14 are kept, so a bad release can be undone.", "每次部署主站前自动备份一份，保留最近 14 份，出问题可以恢复。")),
    "07/.github/workflows/": E(L("Automatic jobs on GitHub: they run by themselves when their moment comes.", "GitHub 上的“自动任务”：条件一到就自己运行，不用人动手。"), L("Someone merges a change → sync runs → staging is deployed.", "有人合并了改动 → 自动同步 → 自动部署测试站。")),
    "07/.github/workflows/sync.yml": E(L("When a sub-repo merges something, bring it in, rebuild app/ and update the staging branch.", "子仓库一有合并，就自动拉取、重新生成 app/、更新测试站的分支。"), L("A change in <app>-login is merged at 10:00; by 10:05 main has the new login/.", "<app>-login 10:00 合并了改动，10:05 主仓库就有了最新的 login/。")),
    "07/.github/workflows/push-shared.yml": E(L("When shared content changes, send it to every sub-repo's _shared/.", "共享内容一变，就自动推到所有子仓库的 _shared/。"), L("home.html is updated in <app>-siteframe_vis; every repo's _shared/html-layout/home.html updates by itself.", "<app>-siteframe_vis 更新了 home.html，所有仓库的 _shared/html-layout/home.html 自动更新。")),
    "07/.github/workflows/check.yml": E(L("Automatic checks: does the code build, do the smoke tests pass?", "自动检查：代码能不能打包成功、冒烟测试能不能通过。"), L("Someone deletes a file by mistake and the build breaks; this turns red.", "有人不小心删了一个文件导致报错，这里就会变红。")),
    "07/.github/workflows/notify.yml": E(L("When a check fails, opens an Issue (a to-do note) in the sub-repo at fault, so the right person hears about it.", "检查失败时，自动在出问题的子仓库开一个 Issue（问题单），通知对应的人。"), L("The activity list's test fails → an Issue “smoke test failed” appears in the activities repo.", "活动列表的测试没通过 → activities 仓库里自动出现一条“测试失败”的 Issue。")),
    "07/.github/workflows/deploy-staging.yml": E(L("Deploys the staging site automatically.", "自动部署测试站。"), L("A few minutes after main updates, staging runs the newest version and developers can check it there.", "主仓库一更新，几分钟后测试站就是最新版本，开发者可以上去检查。")),
    "07/.github/workflows/deploy-prod.yml": E(L("Deploys the live site every Friday on a schedule.", "每周五定时部署主站。"), L("All the changes confirmed this week reach real users together on Friday.", "本周所有确认过的改动，周五统一上线给真实用户。")),
    /* group headings and the folder each group copies in */
    g00: E(L("The first files everyone reads: what the project is, its rules, and the detailed notes.", "所有人最先读的文件：项目是什么、规则是什么，以及更详细的技术文档。"),
      L("A new developer joins Growplora: they read README to see the big picture, then RULES to know what they may and may not do.", "新开发者加入 Growplora：先读 README 了解全貌，再读 RULES 知道哪些能做、哪些不能做。")),
    g01: E(L("The site frame: which pages exist, how each page is split into slots, and the navigation bar and footer around them. It is built in <app>-siteframe_vis; main gets a copy.", "网站的外框：有哪些页面、每页分成哪些空位，以及包在外面的导航栏和页脚。在 <app>-siteframe_vis 里做，主仓库拿到的是复制品。"),
      L("Like the floor plan of a shopping mall: siteframe_vis decides where the shops are and builds the corridors; each feature runs its own shop inside.", "就像商场的平面图：siteframe_vis 决定每家店在哪、修好走廊，每个功能在自己的店里开店。")),
    g02: E(L("Who you are and what you may do: signing in, roles, the gatekeeper, and the tables about people. It is built in <app>-login; main gets a copy.", "“你是谁、你能做什么”：登录、角色、门卫，以及和“人”有关的数据表。在 <app>-login 里做，主仓库拿到的是复制品。"),
      L("Parent Wang signs in with Google, is recognised as a parent, can sign her child up for activities, but cannot open the admin pages.", "家长小王用 Google 登录，被认出是“家长”，可以给孩子报名活动，但进不了管理后台。")),
    g03: E(L("One feature: a small, standalone product with its own repo. Main copies each feature in as its own folder; features are never nested inside each other.", "一个功能：一个独立的小产品，有自己的仓库。主仓库把每个功能复制进来，各自一个文件夹，互不嵌套。"),
      L("Growplora has activities/ (the activity list) and map/ (the activity map). They sit side by side in main, each built by its own developer.", "Growplora 有 activities/（活动列表）和 map/（活动地图）两个功能，在主仓库里并排放着，各由自己的开发负责。")),
    g04: E(L("The site's index, written by a script: which addresses exist and, for each one, which page sketch, which features and which roles. No real code of its own.", "网站的目录，由脚本自动写：有哪些网址，每个网址用哪个版面、放哪些功能、哪些角色能进。它自己几乎没有代码。"),
      L("Like a mall directory board: it lists “2nd floor, shop 3: activity map” but the shop itself is elsewhere. It lives in main, not in siteframe_vis, because it combines siteframe_vis, login and every feature, and only main sees them all. The folder itself must be called app/: the web framework (Next.js) finds the site's pages by that name.", "就像商场门口的楼层指引牌：写着“2 楼 3 号：活动地图”，但店本身在别处。它放在主仓库而不是 siteframe_vis 里，因为它要把 siteframe_vis、login 和所有功能拼在一起，只有主仓库能同时看到它们。文件夹本身必须叫 app/：网站框架（Next.js）靠这个名字找到网站的页面。")),
    g05: E(L("Preloaded data, such as product info: every feature may read it, none may change it. It is kept in <app>-data; main gets a copy. Each feature keeps its own tables in its own folder.", "预装数据，比如产品信息：所有功能都能读，都不能改。在 <app>-data 里维护，主仓库拿到的是复制品。每个功能自己的表放在各自的文件夹里。"),
      L("Product info and venue lists are loaded here once; the activity list and the activity map both read them. activities_signups is written by the sign-up feature, so it stays in that feature.", "产品信息、场地名单在这里预先装好，“活动列表”和“活动地图”都读它；activities_signups（报名表）由报名功能自己写，就留在那个功能里。")),
    g06: E(L("Everything that needs a secret key: outside services, the connection to the real database, and the list of keys. Only main has these.", "所有需要密钥的东西：外部服务、连接真实数据库的部分、密钥清单。只有主仓库有。"),
      L("Sending a sign-up confirmation email needs the email service's key, which only main holds. During development, sub-repos use a fake email sender.", "发报名确认邮件要用邮件服务的密钥，这个密钥只在主仓库里。子仓库开发时用的是假的发信器。")),
    g07: E(L("The machinery that keeps everything moving: carrying content between repos, publishing the site, copying and backing up the database, and automatic checks.", "让一切自动运转的“机器”：在仓库之间搬内容、发布网站、复制和备份数据库、自动检查。"),
      L("A developer merges at 10:00 → main pulls it in → staging updates → they check it and send an email note → Friday it goes live.", "开发者 10:00 合并改动 → 主仓库拉进来 → 测试站更新 → 开发者检查后发邮件说明 → 周五上线。")),
    /* only in the sub-repos */
    "*:playground/": E(
      L("A small shell that runs this repo on its own: pretend sign-in plus fake data, no main needed. Claude and the automatic tests use it.", "让这个仓库自己就能跑起来的小外壳：模拟登录 + 假数据，不需要主仓库。Claude 开发和自动测试都用它。"),
      L("The activity-list developer runs it, signs in as fake parent Wang, and sees the list filled with fake activities, all without touching the real site.", "做活动列表的开发运行它，以假家长小王的身份登录，就能看到填满假活动的列表，完全不碰真实网站。")),
    "*:.github/workflows/check.yml": E(
      L("This repo's own automatic check: every time someone opens a PR, it builds the code and runs the smoke tests on fake data.", "这个仓库自己的自动检查：每次有人提 PR，就自动打包代码，并用假数据跑冒烟测试。"),
      L("A login change breaks the sign-in page; the PR shows a red cross before anyone merges it.", "某次改动把登录页弄坏了，PR 上会先出现一个红叉，合并之前就能发现。")),
  };
})();
