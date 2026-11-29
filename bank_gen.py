# -*- coding: utf-8 -*-
"""24 点分级题库生成器（三年级竞赛特训用）。

规则：
- 数字取 1~13，四张牌（可重复），只用 + - × ÷ 和合并顺序（等价于括号）。
- 只保留"每一步中间结果都是非负整数"的解法，避免出现分数/负数，
  符合三年级孩子的认知水平；孩子看到的每一张卡都是整数。
- 全量纳入所有有解组合，保证「按规律分组」时每组都有足够题量可刷。
- 为每道题的每个「最后一步套路」各挑一条教学友好解法，实现一题多组。
- 按难度分成 L1 / L2 / L3 三级；思路标签与三层提示在前端运行时生成。
"""
import json
import itertools
from collections import Counter

MAX_SOLUTIONS = 70
MAX_INTERMEDIATE = 120


def search(vals, steps, out):
    """递归合并：从 vals 中任选两数做一次运算，直到剩一个数。"""
    if len(out) >= MAX_SOLUTIONS:
        return
    if len(vals) == 1:
        if vals[0] == 24:
            out.append(tuple(steps))
        return

    n = len(vals)
    used_pairs = set()
    used_next = set()
    for i in range(n):
        for j in range(i + 1, n):
            a, b = vals[i], vals[j]
            if (a, b) in used_pairs:
                continue
            used_pairs.add((a, b))
            rest = [vals[k] for k in range(n) if k != i and k != j]

            cands = [(a + b, '+', a, b), (a * b, '×', a, b)]
            for x, y in ((a, b), (b, a)):
                if x - y >= 0:
                    cands.append((x - y, '-', x, y))
            for x, y in ((a, b), (b, a)):
                if y != 0 and x % y == 0:
                    cands.append((x // y, '÷', x, y))

            for r, op, x, y in cands:
                if r < 0 or r > MAX_INTERMEDIATE:
                    continue
                step = (x, op, y, r)
                new_vals = tuple(sorted(rest + [r]))
                # 同一层里，相同的新状态只搜一次，显著减少重复分支
                sig = (new_vals, step)
                if sig in used_next:
                    continue
                used_next.add(sig)
                search(new_vals, steps + [list(step)], out)
                if len(out) >= MAX_SOLUTIONS:
                    return


def dedup(sols):
    seen = set()
    uniq = []
    for s in sols:
        sig = tuple(sorted((a, op, b, r) for a, op, b, r in s))
        if sig not in seen:
            seen.add(sig)
            uniq.append(s)
    return uniq


def pick_best(sols):
    """挑一条最适合讲给孩子听的解法路径。"""
    def score(s):
        v = 0
        a, op, b, r = s[-1]
        # 最后一步是经典乘法好朋友，最容易理解
        if op == '×' and sorted((a, b)) in ([3, 8], [4, 6], [2, 12], [1, 24]):
            v -= 30
        if op == '+':
            v -= 8
        if op == '-':
            v += 4
        # 少用除法、中间值别太大
        for x, o, y, rr in s:
            if o == '÷':
                v += 6
            if rr > 40:
                v += 3
            if x == 0 or y == 0:
                v += 5
        return v

    return min(sols, key=score)


# ============ 解题规律分组 ============
# 按「最后一步怎么凑出 24」分类。同一组的题解法结构完全一样，
# 集中刷才能把这个套路练成条件反射；一题可同时属于多个组。
GROUPS = [
    ('mul38',  '3 × 8 好朋友',  '先凑出 3 和 8，再相乘'),
    ('mul46',  '4 × 6 好朋友',  '先凑出 4 和 6，再相乘'),
    ('mul212', '2 × 12 好朋友', '先凑出 2 和 12，再相乘'),
    ('mul1',   '凑 1 消去',     '把多余的一张牌变成 1，乘进去大小不变'),
    ('add',    '加法凑 24',     '把 24 拆成两个数相加，分别凑出来'),
    ('sub',    '减法凑 24',     '多退少补：先凑大一点，再减掉多余的'),
    ('div',    '除法凑 24',     '先凑出 48 / 72 / 96，再整除成 24'),
]
GROUP_ORDER = [g[0] for g in GROUPS]


def route_group(steps):
    """一条解法属于哪个规律组：只看最后一步。"""
    a, op, b, r = steps[-1]
    if op == '×':
        pair = tuple(sorted((a, b)))
        return {(3, 8): 'mul38', (4, 6): 'mul46', (2, 12): 'mul212',
                (1, 24): 'mul1'}.get(pair, 'other')
    return {'+': 'add', '-': 'sub', '÷': 'div'}[op]


def classify(nums, sols, best):
    cnt = len(sols)
    maxn = max(nums)
    has_pair = any(
        nums[i] * nums[j] == 24
        for i in range(4) for j in range(i + 1, 4)
    )
    a, op, b, _ = best[-1]
    classic = op == '×' and sorted((a, b)) in ([3, 8], [4, 6], [2, 12])
    # hard = 真正需要特训的难题：解法极少、或大牌且没有直观乘法好朋友
    hard = (cnt <= 3) or (maxn >= 10 and not classic) or (maxn >= 12 and cnt <= 8)

    if maxn <= 9 and has_pair and cnt >= 4:
        level = 'L1'
    elif maxn <= 10 and cnt >= 3 and not hard:
        level = 'L2'
    else:
        level = 'L3'
    return level, cnt, hard, classic


def main():
    buckets = {'L1': [], 'L2': [], 'L3': []}
    group_count = Counter()
    total = 0
    solvable = 0
    for nums in itertools.combinations_with_replacement(range(1, 14), 4):
        total += 1
        out = []
        search(tuple(nums), [], out)
        sols = dedup(out)
        if not sols:
            continue
        solvable += 1

        # 把这道题的所有解法按「最后一步套路」分桶，每桶挑一条最好讲的路径。
        # 于是同一道题可以同时出现在多个规律组，且每组看到的解法都符合该组规律。
        by_group = {}
        for s in sols:
            by_group.setdefault(route_group(s), []).append(s)
        routes = {g: pick_best(ss) for g, ss in by_group.items()}
        groups = [g for g in GROUP_ORDER if g in routes]
        groups += [g for g in routes if g not in GROUP_ORDER]  # other 兜底
        main_g = groups[0]
        best = routes[main_g]

        level, cnt, hard, classic = classify(nums, sols, best)
        buckets[level].append({
            'n': list(nums),
            'steps': best,          # 主解法（学习模式默认用）
            'routes': routes,       # 每个规律组各自对应的解法
            'groups': groups,
            'cnt': cnt,
            'hard': hard,
            'classic': classic,
            'key': '-'.join(map(str, nums)),
            '_sum': sum(nums),
            '_max': max(nums),
        })
        for g in groups:
            group_count[g] += 1

    print(f'枚举组合 {total}，有整数解法 {solvable}（全部纳入题库）')
    for lv in buckets:
        print(f'  {lv}: {len(buckets[lv])} 题')
    print('--- 各规律组可用题量（一题可属多组）---')
    for g, name, tip in GROUPS:
        print(f'  {g:8s} {name:14s} {group_count[g]:5d} 题')
    if group_count.get('other'):
        print(f'  other   其他           {group_count["other"]} 题')

    # 由易到难排序：解法多的先出；排序用的临时字段不写进题库
    for lv in buckets:
        buckets[lv].sort(key=lambda q: (q['_max'] + q['_sum'] * 0.1, -q['cnt'], q['hard']))
        for q in buckets[lv]:
            q.pop('_sum', None)
            q.pop('_max', None)

    with open('bank.json', 'w', encoding='utf-8') as f:
        json.dump(buckets, f, ensure_ascii=False, separators=(',', ':'))
    print('已写出 bank.json（全量题库）')
    print('  含 hard 难题:', sum(1 for lv in buckets for q in buckets[lv] if q['hard']))

    # 抽样检查
    for lv in ('L1', 'L2', 'L3'):
        q = buckets[lv][len(buckets[lv]) // 2]
        print(f'  样例 {lv}: {q["n"]} 主组={q["groups"][0]} 可练组={q["groups"]}')


if __name__ == '__main__':
    main()
