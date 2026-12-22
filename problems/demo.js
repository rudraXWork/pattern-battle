// LeetCode IDs identify the exercises. All stdin formats, prose and fixtures are local.
const tasks = [];
const ints = s => s.split(/\s+/).map(Number);
const list = s => ints(s).slice(1);
const vector = a => a.length + '\n' + a.join(' ');
const yes = value => value ? 'true' : 'false';
const many = Array.from({length: 1500}, (_, i) => (i * 37) % 101 - 50);

function task(number, input, output, hint, solve, cases) {
  tasks.push({ number, input, output, hint, solve, cases });
}

task(121, 'Read n, then n daily prices in order (1 to 100000 days, prices 0 to 10000).',
  'Print the best gain from buying once and selling on a later day. Print 0 if no trade helps.',
  'Keep the cheapest earlier price as you scan.', s => {
    let low = Infinity, gain = 0;
    for (const x of list(s)) { low = Math.min(low, x); gain = Math.max(gain, x - low); }
    return gain;
  }, [[8,3,9,1,4],[9,7,4],[1],[0,10000],[6,6,6],[4,8,1,2],[7,1,2,9],[5,3,5,3,5],many.map(Math.abs)].map(vector));

task(344, 'Read one line of 1 to 100000 English letters.',
  'Print the letters in reverse order, preserving case. Try swapping characters in place.',
  'Move both ends toward the center.', s => [...s].reverse().join(''),
  ['Rudra','code','x','AA','Az','racecar','BBbaZ','Ab'.repeat(800)]);

task(125, 'Read a full line of 1 to 100000 printable ASCII characters, including spaces.',
  'Ignore punctuation, spaces and letter case. Print true if the remaining letters and digits read the same both ways, otherwise false. An empty remainder counts as true.',
  'Skip non-alphanumeric characters at each end.', s => {
    const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return yes(clean === [...clean].reverse().join(''));
  }, ['Step on no pets!','code 7','?!!','7A7','A9','x','1 a, A 1','0P','ab'.repeat(700)+'a']);

task(3, 'Read one line of 1 to 50000 English letters and digits. Case matters.',
  'Print the length of the longest contiguous section in which no character occurs twice.',
  'Move the left boundary past a repeated character without moving backwards.', s => {
    let start = 0, best = 0;
    const seen = new Map();
    for (let i=0; i<s.length; i++) {
      start = Math.max(start, (seen.get(s[i]) ?? -1) + 1);
      seen.set(s[i], i);
      best = Math.max(best, i-start+1);
    }
    return best;
  }, ['abcaef','zzzz','x','abba','dvdf','abcd','Zz0Z','tmmzuxt','abcde'.repeat(800)]);

task(217, 'Read n followed by n integers (1 to 100000 entries, each between -1000000000 and 1000000000).',
  'Print true if any value occurs more than once, otherwise false.',
  'Compare the number of distinct values with n.', s => yes(new Set(list(s)).size < list(s).length),
  [[5,-2,5],[8,2,3],[0],[1,1],[-1,0,1],[-1000000000,1000000000,-1000000000],many,Array.from({length:2000},(_,i)=>i)].map(vector));

task(509, 'Read one integer n from 0 to 30.',
  'Print F(n). Start with F(0) = 0 and F(1) = 1. Each later term adds the preceding two.',
  'Cache recursive results to avoid repeated calls.', s => {
    let a=0,b=1;
    for(let i=0;i<Number(s);i++) [a,b]=[b,a+b];
    return a;
  }, ['7','4','0','1','2','3','12','23','30']);

task(876, 'Read the length n of a singly linked list, then its node values from head to tail (1 to 100 nodes, values 1 to 100).',
  'Print the values starting at the middle node through the tail, separated by spaces. For even n start at the second of the two middle nodes.',
  'Advance a fast pointer twice for each step of a slow pointer.', s => list(s).slice(Math.floor(list(s).length/2)).join(' '),
  [[8,2,6],[7,1,3,9],[5],[6,1],[4,4,4,4],[1,7,1,9,8],[8,3,9,4,1,7],Array.from({length:100},(_,i)=>i+1)].map(vector));

task(20, 'Read one string of 1 to 10000 characters drawn from ()[]{}.',
  'Print true if every closing bracket matches the most recent unmatched opening bracket and none remain open. Otherwise print false.',
  'Store the expected closing brackets on a stack.', s => {
    const stack=[], close={'(':')','[':']','{':'}'};
    for(const c of s) {
      if(close[c]) stack.push(close[c]);
      else if(stack.pop() !== c) return 'false';
    }
    return yes(!stack.length);
  }, ['{[()]}[]','([)]','(',')','()','([]','{}[]()','}{','('.repeat(1000)+')'.repeat(1000)]);

task(933, 'Read n and then n strictly increasing call times in milliseconds (1 to 10000 calls, times 1 to 1000000000).',
  'For each time t print the number of calls from t - 3000 through t, including both endpoints. Separate counts by spaces.',
  'Evict only times strictly below the lower bound.', s => {
    let left=0;
    return list(s).map((t,i,a)=>{ while(a[left]<t-3000) left++; return i-left+1; }).join(' ');
  }, [[10,30,3010,3011],[4,5000],[1],[1,3001],[1,3002],[100,101,102,99999],[1,2,3001,3002,3003],[999999999,1000000000],Array.from({length:1200},(_,i)=>i*10+1)].map(vector));

task(704, 'Read n and a target, then n strictly increasing integers (1 to 10000 entries, all values and the target between -10000 and 10000).',
  'Print the zero-based index of the target or -1 if absent. Aim for logarithmic search time.',
  'Discard half the interval after comparing the middle value.', s => ints(s).slice(2).indexOf(ints(s)[1]),
  ['5 4\n-8 -1 4 9 12','3 3\n2 4 6','1 0\n0','1 9\n4','3 -7\n-7 -2 1','4 9\n0 2 5 9','2 -1\n0 1','3 7\n1 3 5','1500 987\n'+Array.from({length:1500},(_,i)=>i).join(' ')]);

task(912, 'Read n followed by n integers (1 to 50000 entries, each between -50000 and 50000).',
  'Print every value in ascending order, separated by spaces. Preserve duplicate values. Implement the sorting algorithm yourself.',
  'Merge two sorted halves using a temporary buffer.', s => list(s).sort((a,b)=>a-b).join(' '),
  [[4,1,4,-3],[10,2,0],[1],[-1,-2,-3],[7,7,7],[50000,0,-50000],[1,2,3,4],many].map(vector));

task(104, 'Read the level-order tokens of a binary tree on one line. Use null for a missing node. Each real node takes the next two tokens as its children, left first. Omitted trailing children are missing. At most 10000 nodes with integer values from -100 to 100.',
  'Print the number of nodes on a longest root-to-leaf path. A tree given as null has depth 0.',
  'Count how many layers a breadth-first traversal visits.', s => {
    const tokens=s.split(' '), depths=[1];
    let depth=0;
    for (let i=0;i<tokens.length;i++) {
      if(tokens[i]==='null') continue;
      depth=depths[i];
      depths.push(depth+1,depth+1);
    }
    return depth;
  }, ['8 2 6 null 4','1 2','null','0','4 null 5 null 6 null 7','1 2 3 4 5 6 7','-2 0 null null 4','1 null '.repeat(500)+'1']);

task(215, 'Read n and k, then n integers (1 <= k <= n <= 100000, values between -10000 and 10000).',
  'Print the value at position k when counting from the largest down. Equal entries each occupy a position.',
  'Keep just the largest k elements in a min-heap.', s => ints(s).slice(2).sort((a,b)=>b-a)[ints(s)[1]-1],
  ['5 2\n8 3 8 2 1','4 3\n7 -3 5 0','1 1\n-2','3 3\n1 0 -1','3 1\n-4 -5 -7','4 2\n1 1 1 1','3 2\n10000 0 -10000','1500 800\n'+many.join(' ')]);

task(200, 'Read rows and columns (each 1 to 300), then one uninterrupted string of 0s and 1s per row. A 1 denotes land.',
  'Print the number of separate land regions. Only horizontal and vertical neighbors connect.',
  'Mark every cell reached in a flood fill before starting another region.', s => {
    const grid=s.split('\n').slice(1).map(row=>[...row]);
    let count=0;
    for (const [r,row] of grid.entries()) for(let c=0;c<row.length;c++) {
      if(row[c]!=='1') continue;
      count++;
      const stack=[[r,c]];
      while(stack.length) {
        const [i,j]=stack.pop();
        if(grid[i]?.[j]!=='1') continue;
        grid[i][j]='0';
        stack.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);
      }
    }
    return count;
  }, ['2 3\n110\n001','2 2\n11\n11','1 1\n0','1 1\n1','3 3\n101\n010\n101','1 6\n101101','3 1\n1\n0\n1','3 3\n111\n101\n111','40 40\n'+Array(40).fill('1'.repeat(40)).join('\n')]);

task(70, 'Read the number of stairs n (1 to 45).',
  'Starting at ground level, take either one or two stairs per move. Print how many different move sequences reach exactly n. Order matters.',
  'Group the paths by the size of their final move.', s => {
    let a=1,b=1;
    for(let i=2;i<=Number(s);i++) [a,b]=[b,a+b];
    return b;
  }, ['4','6','1','2','3','10','22','40','45']);

const references = [
  {"number":121,"patternId":"p-arrays","slug":"best-time-to-buy-and-sell-stock","title":"Best Time to Buy and Sell Stock","difficulty":"EASY"},
  {"number":344,"patternId":"p-strings","slug":"reverse-string","title":"Reverse String","difficulty":"EASY"},
  {"number":125,"patternId":"p-two-pointers","slug":"valid-palindrome","title":"Valid Palindrome","difficulty":"EASY"},
  {"number":3,"patternId":"p-sliding-window","slug":"longest-substring-without-repeating-characters","title":"Longest Substring Without Repeating Characters","difficulty":"MEDIUM"},
  {"number":217,"patternId":"p-hashing","slug":"contains-duplicate","title":"Contains Duplicate","difficulty":"EASY"},
  {"number":509,"patternId":"p-recursion","slug":"fibonacci-number","title":"Fibonacci Number","difficulty":"EASY"},
  {"number":876,"patternId":"p-linked-lists","slug":"middle-of-the-linked-list","title":"Middle of the Linked List","difficulty":"EASY"},
  {"number":20,"patternId":"p-stacks","slug":"valid-parentheses","title":"Valid Parentheses","difficulty":"EASY"},
  {"number":933,"patternId":"p-queues","slug":"number-of-recent-calls","title":"Number of Recent Calls","difficulty":"EASY"},
  {"number":704,"patternId":"p-binary-search","slug":"binary-search","title":"Binary Search","difficulty":"EASY"},
  {"number":912,"patternId":"p-sorting","slug":"sort-an-array","title":"Sort an Array","difficulty":"MEDIUM"},
  {"number":104,"patternId":"p-trees","slug":"maximum-depth-of-binary-tree","title":"Maximum Depth of Binary Tree","difficulty":"EASY"},
  {"number":215,"patternId":"p-heap","slug":"kth-largest-element-in-an-array","title":"Kth Largest Element in an Array","difficulty":"MEDIUM"},
  {"number":200,"patternId":"p-graphs","slug":"number-of-islands","title":"Number of Islands","difficulty":"MEDIUM"},
  {"number":70,"patternId":"p-dp","slug":"climbing-stairs","title":"Climbing Stairs","difficulty":"EASY"}
];

export function buildDemo(patterns) {
  return tasks.map(({number, input, output, hint, solve, cases}) => {
    const ref = references.find(r => r.number === number);
    const pattern = patterns.find(p => p.id === ref.patternId);
    const id = 'demo-' + number;
    const link = 'https://leetcode.com/problems/' + ref.slug + '/';
    const tests = cases.map(value => ({input: value+'\n', expected: String(solve(value))+'\n'}));
    const problem = {
      id, slug: id, title: '#' + number + ' · ' + ref.title,
      patternId: pattern.id, patternName: pattern.name, difficulty: ref.difficulty,
      timeLimitMs: 3000, memoryLimitMb: 256, xp: ref.difficulty === 'EASY' ? 40 : 70,
      statementMd: output + '\n\n### Input\n\n' + input +
        '\n\n### Submission\n\nRead standard input and print only the answer. Use Java 21 (public class Main), Python 3 or C++17.' +
        '\n\nAdapted for Pattern Battle from [LeetCode #' + number + '](' + link + '). Tests and scores are local.',
      hints: [hint], samples: tests.slice(0,2)
    };
    return {problem, hidden: tests.slice(2)};
  });
}
