# -*- coding: utf-8 -*-
"""24 点分级题库生成器（三年级竞赛特训用）。

规则：
- 数字取 1~13，四张牌（可重复），只用 + - × ÷ 和合并顺序（等价于括号）。
- 只保留"每一步中间结果都是非负整数"的解法，避免出现分数/负数，
  符合三年级孩子的认知水平；孩子看到的每一张卡都是整数。
- 为每道题挑选一条"教学友好"的最优解法路径，并生成思路标签与三层提示。
- 按难度分成 L1 / L2 / L3 三级，L3 为需要重点特训的难题。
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


def make_idea(nums, steps, cnt):
    """生成这道题的解题思路标签 + 三层提示。"""
    a, op, b, r = steps[-1]
    tags = []
    if op == '×':
        tags.append(f"找乘法好朋友：{a} × {b} = 24")
        h1 = "倒着想！24 可以拆成两个数相乘，比如 3×8、4×6、2×12。先看看手里的牌能不能凑出这样的一对。"
    elif op == '+':
        tags.append(f"拆成两半：{a} + {b} = 24")
        h1 = "倒着想！24 可以拆成两个数相加。先想办法凑出一个接近 24 的数，再补上剩下的一点。"
    elif op == '-':
        tags.append(f"多退少补：{a} - {b} = 24")
        h1 = "试试『多退少补』：先凑出一个比 24 大一点点的数，再把多出来的减掉。"
    else:
        tags.append(f"除法凑 24：{a} ÷ {b} = 24")
        h1 = "24 也能由除法得到，比如 48÷2 = 24。先想想怎么把被除数凑出来。"

    ops = [s[1] for s in steps]
    if '÷' in ops:
        tags.append("这题要用到 ÷（注意要能整除）")
        h1 += " 这道题会用到除法哦。"
    if '-' in ops:
        tags.append("先用减法把数变小")
    if cnt <= 2:
        tags.append("解法很少 · 要一步一步倒着推")
        h1 += " 这题解法不多，别乱碰，按顺序倒着推更有效。"
    if max(nums) >= 11:
        tags.append("大数字：先想办法变小")
        h1 += " 数字比较大，先用减或除把它变小会更容易。"

    x, o, y, rr = steps[0]
    h2 = f"第一步：先算 {x} {o} {y} = {rr}，把这两张牌合成一张。"
    return tags, h1, h2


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
        best = pick_best(sols)
        level, cnt, hard, classic = classify(nums, sols, best)
        tags, h1, h2 = make_idea(nums, best, cnt)
        buckets[level].append({
            'n': list(nums),
            'steps': best,
            'tags': tags,
            'h1': h1,
            'h2': h2,
            'cnt': cnt,
            'hard': hard,
            'classic': classic,
            'key': '-'.join(map(str, nums)),
            '_sum': sum(nums),
            '_max': max(nums),
        })

    print(f'枚举组合 {total}，有整数解法 {solvable}')
    for lv in buckets:
        print(f'  {lv}: {len(buckets[lv])} 题')

    # 等间隔抽样：按 (最大牌, 牌面之和, 解法数) 排序，保证题目多样、难度渐进
    def sample(arr, want):
        arr = sorted(arr, key=lambda q: (q['_max'], q['_sum'], q['cnt'], q['key']))
        if len(arr) <= want:
            return list(arr)
        idx = [round(i * (len(arr) - 1) / (want - 1)) for i in range(want)]
        return [arr[i] for i in idx]

    selected = {}
    # L3 里真正的 hard 题占 2/3，难题特训才有针对性
    l3_hard = [q for q in buckets['L3'] if q['hard']]
    l3_rest = [q for q in buckets['L3'] if not q['hard']]
    plan = {
        'L1': sample(buckets['L1'], 80),
        'L2': sample(buckets['L2'], 70),
        'L3': sample(l3_hard, 54) + sample(l3_rest, 26),
    }
    for lv, picked in plan.items():
        # 让玩家先遇到更容易的题
        picked.sort(key=lambda q: (q['_max'] + q['_sum'] * 0.1, -q['cnt'], q['hard']))
        for q in picked:
            q.pop('_sum', None)
            q.pop('_max', None)
        selected[lv] = picked

    with open('bank.json', 'w', encoding='utf-8') as f:
        json.dump(selected, f, ensure_ascii=False, separators=(',', ':'))
    print('已写出 bank.json')
    for lv in ('L1', 'L2', 'L3'):
        print(f'  {lv} 抽取 {len(selected[lv])} 题；特训难题 {sum(1 for q in selected[lv] if q["hard"])}')
    print(f'  全部 hard 题共 {len(l3_hard)} 道，题库内 {sum(1 for lv in selected for q in selected[lv] if q["hard"])} 道')

    # 抽样检查几道题
    for lv in ('L1', 'L2', 'L3'):
        q = selected[lv][len(selected[lv]) // 2]
        print(f'  样例 {lv}: {q["n"]} -> {q["steps"]} | {q["tags"][0]}')


if __name__ == '__main__':
    main()
