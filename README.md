# 奖学金雷达

日本留学生奖学金查询网站。数据根据大学、财团、JASSO 和文部科学省的公告人工整理，申请前请看官方原文。

- `data.js`：奖学金数据，改这里就能更新网站
- `filter.js`：筛选和状态；`app.js`：界面；`style.css`：样式
- `check/check.py`：每周一自动检查官网，有变化时在 Issues 里提醒
- `build.py`：合成一个可双击打开的 HTML 文件
