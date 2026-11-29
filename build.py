# -*- coding: utf-8 -*-
"""把题库注入 HTML 模板，生成可直接双击运行的单文件游戏。"""
import json
import re
from collections import Counter
from pathlib import Path

BASE = Path(__file__).parent
bank = json.loads((BASE / 'bank.json').read_text(encoding='utf-8'))

# ---------- 题库校验：每一步的操作数必须来自当前手牌，且运算结果正确 ----------
def expected(x, op, y):
    if op == '+': return x + y
    if op == '-': return x - y
    if op == '×': return x * y
    if op == '÷':
        if y == 0 or x % y != 0: raise ValueError('非整除')
        return x // y
    raise ValueError('未知运算符 ' + op)

def check_route(nums, steps, label):
    """校验一条解法：操作数来自手牌、每步运算正确、无非负整数越界、最终只剩 24。"""
    c = Counter(nums)
    assert len(nums) == 4 and len(steps) == 3, (label, '步数错误')
    for x, op, y, r in steps:
        if x == y:
            assert c[x] >= 2, (label, '重复牌不足', x)
            c[x] -= 2
        else:
            assert c[x] >= 1 and c[y] >= 1, (label, '操作数不在手牌', x, y)
            c[x] -= 1; c[y] -= 1
        assert expected(x, op, y) == r, (label, '运算错误', x, op, y, r)
        assert r >= 0, (label, '出现负数中间值')
        c[r] += 1
    left = {k: v for k, v in c.items() if v > 0}
    assert left == {24: 1}, (label, '最终结果不是 24', left)


def last_group(steps):
    a, op, b, r = steps[-1]
    if op == '×':
        pair = tuple(sorted((a, b)))
        return {(3, 8): 'mul38', (4, 6): 'mul46', (2, 12): 'mul212',
                (1, 24): 'mul1'}.get(pair, 'other')
    return {'+': 'add', '-': 'sub', '÷': 'div'}[op]


checked = 0
routes_checked = 0
group_count = Counter()
for lv, arr in bank.items():
    for q in arr:
        assert q['groups'] and set(q['groups']) == set(q['routes'].keys()), (q['key'], '分组不一致')
        assert q['steps'] == q['routes'][q['groups'][0]], (q['key'], '主解法不匹配')
        check_route(q['n'], q['steps'], q['key'])
        for g, steps in q['routes'].items():
            check_route(q['n'], steps, q['key'] + '/' + g)
            assert last_group(steps) == g, (q['key'], g, '解法与分组规律不符')
            routes_checked += 1
            group_count[g] += 1
        checked += 1
print(f'题库校验通过：{checked} 道题 / {routes_checked} 条分组解法，运算、用牌、结果、规律全部一致')
print('  各组题量:', dict(group_count))

# ---------- 注入 ----------
tpl = (BASE / 'game.template.html').read_text(encoding='utf-8')
assert '__BANK_JSON__' in tpl, '模板缺少占位符'
data = json.dumps(bank, ensure_ascii=False, separators=(',', ':'))
assert '</script' not in data.lower(), '题库内容包含危险字符串'
html = tpl.replace('__BANK_JSON__', data)
out = BASE / '24点挑战赛.html'
out.write_text(html, encoding='utf-8')
# index.html 是 GitHub Pages 的入口，必须与主文件保持同步，否则线上会停留在旧版本
(BASE / 'index.html').write_text(html, encoding='utf-8')
print(f'已生成 {out.name} + index.html（各 {len(html.encode("utf-8")) // 1024} KB，单文件、无需联网/服务器）')

# ---------- 抽出 JS 供 node 语法检查 ----------
scripts = re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>', html, re.S)
js = [s for s in scripts if 'const BANK' in s]
assert len(js) == 1, '未能定位主脚本'
(BASE / '.syntax_check.js').write_text(js[0], encoding='utf-8')
print('已抽出主脚本供语法检查')
