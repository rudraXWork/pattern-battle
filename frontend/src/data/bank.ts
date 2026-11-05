import type { Difficulty, TestCase } from "./types";

/*
  PLACEHOLDER PROBLEM BANK - five per roadmap pattern, until the content team's
  own problems replace it. Generated; sample outputs come from running a
  reference solution, not from hand-typing.

  Most statements are Engineek's own write-ups of classic ideas. Problems whose
  statement ends with "Adapted from the Exercism exercise ..." are adapted from
  exercism/problem-specifications under the MIT License below.

  The MIT License (MIT)

  Copyright (c) 2014, 2019, 2021 Exercism

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.
*/

export interface BankProblem {
  id: string;
  title: string;
  patternId: string;
  difficulty: Difficulty;
  xp: number;
  statementMd: string;
  samples: TestCase[];
  hints: string[];
}

export const bank: BankProblem[] = [
  {
    "id": "q1",
    "title": "Running Balance",
    "patternId": "p-arrays",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "A wallet starts at zero. You are given n transactions in order, positive for money in and negative for money out. Print the wallet balance after each transaction.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n space-separated integers.\n\n### Output format\n\nn space-separated integers: the balance after each transaction.\n\n### Constraints\n\n- 1 <= n <= 200000\n- -10^9 <= a[i] <= 10^9",
    "samples": [
      {
        "input": "4\n5 -2 10 -7",
        "expected": "5 3 13 6"
      },
      {
        "input": "3\n-1 -1 -1",
        "expected": "-1 -2 -3"
      }
    ],
    "hints": [
      "Each balance is the previous balance plus one transaction.",
      "A 64-bit integer is enough; a 32-bit one is not."
    ]
  },
  {
    "id": "q2",
    "title": "Rotate Right",
    "patternId": "p-arrays",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Shift every element of an array k places to the right. Elements that fall off the end wrap around to the front.\n\n### Input format\n\nThe first line contains n and k.\nThe second line contains n space-separated integers.\n\n### Output format\n\nThe rotated array, space-separated.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 0 <= k <= 10^9",
    "samples": [
      {
        "input": "5 2\n1 2 3 4 5",
        "expected": "4 5 1 2 3"
      },
      {
        "input": "3 7\n10 20 30",
        "expected": "30 10 20"
      }
    ],
    "hints": [
      "Rotating by n changes nothing, so only k mod n matters.",
      "Can you do it in place with three reversals?"
    ]
  },
  {
    "id": "q3",
    "title": "Product of the Others",
    "patternId": "p-arrays",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "For every position i, print the product of all elements except a[i]. Do not use division.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n space-separated integers.\n\n### Output format\n\nn space-separated integers.\n\n### Constraints\n\n- 2 <= n <= 100000\n- -30 <= a[i] <= 30\n- Every answer fits in a 64-bit signed integer.",
    "samples": [
      {
        "input": "4\n1 2 3 4",
        "expected": "24 12 8 6"
      },
      {
        "input": "5\n-1 1 0 -3 3",
        "expected": "0 0 9 0 0"
      }
    ],
    "hints": [
      "Split the answer into a product of everything to the left and everything to the right.",
      "Two passes over the array are enough."
    ]
  },
  {
    "id": "q4",
    "title": "Saddle Points",
    "patternId": "p-arrays",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "You are given a grid of tree heights. A good spot for a tree house is a tree that is the tallest in its row and the shortest in its column. Find every such spot.\n\n### Input format\n\nThe first line contains r and c.\nThe next r lines each contain c integers.\n\n### Output format\n\nOne line per spot, as \"row column\" (1-indexed), sorted by row then column. Print none if there are no spots.\n\n### Constraints\n\n- 1 <= r, c <= 500\n- 0 <= height <= 10^9\n\nAdapted from the Exercism exercise \"Saddle Points\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "3 3\n9 8 7\n5 3 2\n6 6 7",
        "expected": "2 1"
      },
      {
        "input": "2 2\n1 2\n3 4",
        "expected": "1 2"
      }
    ],
    "hints": [
      "Precompute the maximum of every row and the minimum of every column.",
      "Then one pass over the grid decides each cell."
    ]
  },
  {
    "id": "q5",
    "title": "Spiral Matrix",
    "patternId": "p-arrays",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Build an n by n matrix filled with the numbers 1 to n*n, starting in the top-left corner and moving clockwise in an inward spiral.\n\n### Input format\n\nA single integer n.\n\n### Output format\n\nn lines of n space-separated integers.\n\n### Constraints\n\n- 1 <= n <= 100\n\nAdapted from the Exercism exercise \"Spiral Matrix\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "3",
        "expected": "1 2 3\n8 9 4\n7 6 5"
      },
      {
        "input": "4",
        "expected": "1 2 3 4\n12 13 14 5\n11 16 15 6\n10 9 8 7"
      }
    ],
    "hints": [
      "Keep four boundaries: top, bottom, left and right.",
      "After finishing a side, move that boundary inward."
    ]
  },
  {
    "id": "q6",
    "title": "Run-Length Encoding",
    "patternId": "p-strings",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Compress a string by replacing every run of the same character with the run length followed by the character. A run of length one is written as just the character.\n\n### Input format\n\nA single line containing letters and spaces.\n\n### Output format\n\nThe encoded string.\n\n### Constraints\n\n- 1 <= length <= 100000\n- The line contains only A-Z, a-z and spaces.\n\nAdapted from the Exercism exercise \"Run Length Encoding\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "WWWWWWWWWWWWBWWWWWWWWWWWWBBBWWWWWWWWWWWWWWWWWWWWWWWWB",
        "expected": "12WB12W3B24WB"
      },
      {
        "input": "AABCCCDEEEE",
        "expected": "2AB3CD4E"
      }
    ],
    "hints": [
      "Walk the string and count how long the current run is.",
      "Emit a run when the next character differs, and again at the end."
    ]
  },
  {
    "id": "q7",
    "title": "Pangram",
    "patternId": "p-strings",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "A pangram is a sentence that uses every letter of the English alphabet at least once, ignoring case. Decide whether the given sentence is a pangram.\n\n### Input format\n\nA single line of text.\n\n### Output format\n\nyes or no.\n\n### Constraints\n\n- 1 <= length <= 100000\n\nAdapted from the Exercism exercise \"Pangram\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "The quick brown fox jumps over the lazy dog.",
        "expected": "yes"
      },
      {
        "input": "Five quacking zephyrs jolt my wax bed.",
        "expected": "yes"
      }
    ],
    "hints": [
      "Track which of the 26 letters you have seen.",
      "Lowercase everything first."
    ]
  },
  {
    "id": "q8",
    "title": "Common Prefix",
    "patternId": "p-strings",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Find the longest string that every given word starts with.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n space-separated lowercase words.\n\n### Output format\n\nThe longest common prefix, or - if it is empty.\n\n### Constraints\n\n- 1 <= n <= 1000\n- 1 <= word length <= 1000",
    "samples": [
      {
        "input": "3\nflower flow flight",
        "expected": "fl"
      },
      {
        "input": "3\ndog racecar car",
        "expected": "-"
      }
    ],
    "hints": [
      "The prefix can never be longer than the shortest word.",
      "Compare character by character, column by column."
    ]
  },
  {
    "id": "q9",
    "title": "Reverse the Words",
    "patternId": "p-strings",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Reverse the order of the words in a sentence. Words are separated by one or more spaces. The output must have exactly one space between words and none at either end.\n\n### Input format\n\nA single line of text.\n\n### Output format\n\nThe words in reverse order.\n\n### Constraints\n\n- 1 <= length <= 100000\n- The line contains at least one word.",
    "samples": [
      {
        "input": "the sky is blue",
        "expected": "blue is sky the"
      },
      {
        "input": "  hello   world  ",
        "expected": "world hello"
      }
    ],
    "hints": [
      "Split on whitespace, not on a single space.",
      "Doing it in place: reverse the whole string, then each word."
    ]
  },
  {
    "id": "q10",
    "title": "Longest Palindrome Inside",
    "patternId": "p-strings",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Find the longest contiguous substring that reads the same forwards and backwards. If several have the same length, print the one that starts first.\n\n### Input format\n\nA single lowercase word.\n\n### Output format\n\nThe longest palindromic substring.\n\n### Constraints\n\n- 1 <= length <= 3000",
    "samples": [
      {
        "input": "babad",
        "expected": "bab"
      },
      {
        "input": "forgeeksskeegfor",
        "expected": "geeksskeeg"
      }
    ],
    "hints": [
      "Every palindrome has a centre: one character or the gap between two.",
      "Expand outward from each of the 2n-1 centres."
    ]
  },
  {
    "id": "q11",
    "title": "Clean Palindrome",
    "patternId": "p-two-pointers",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Ignoring case and every character that is not a letter or digit, decide whether the line reads the same forwards and backwards.\n\n### Input format\n\nA single line of text.\n\n### Output format\n\nyes or no.\n\n### Constraints\n\n- 1 <= length <= 200000",
    "samples": [
      {
        "input": "A man, a plan, a canal: Panama",
        "expected": "yes"
      },
      {
        "input": "race a car",
        "expected": "no"
      }
    ],
    "hints": [
      "Put one pointer at each end.",
      "Skip characters that do not count, then compare and move both inward."
    ]
  },
  {
    "id": "q12",
    "title": "Sorted Pair Sum",
    "patternId": "p-two-pointers",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "An array is sorted in non-decreasing order. Find two different positions whose values add up to the target. At most one such pair exists.\n\n### Input format\n\nThe first line contains n and target.\nThe second line contains n sorted integers.\n\n### Output format\n\nThe two positions, 1-indexed and in increasing order, or -1 if there is no pair.\n\n### Constraints\n\n- 2 <= n <= 200000\n- -10^9 <= a[i], target <= 10^9",
    "samples": [
      {
        "input": "4 9\n2 7 11 15",
        "expected": "1 2"
      },
      {
        "input": "3 100\n1 2 3",
        "expected": "-1"
      }
    ],
    "hints": [
      "If the sum of the two ends is too big, which end can you safely drop?",
      "Each step drops one element, so the scan is linear."
    ]
  },
  {
    "id": "q13",
    "title": "Zeroes to the Back",
    "patternId": "p-two-pointers",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Move every zero to the end of the array while keeping the other elements in their original order.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers.\n\n### Output format\n\nThe rearranged array, space-separated.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "5\n0 1 0 3 12",
        "expected": "1 3 12 0 0"
      },
      {
        "input": "3\n0 0 1",
        "expected": "1 0 0"
      }
    ],
    "hints": [
      "Keep a write pointer for where the next non-zero belongs.",
      "Fill whatever is left with zeroes."
    ]
  },
  {
    "id": "q14",
    "title": "Widest Container",
    "patternId": "p-two-pointers",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Vertical walls stand at positions 1 to n with the given heights. Choose two walls so that, together with the ground, they hold the most water. The water held is the distance between the walls times the height of the shorter wall.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n heights.\n\n### Output format\n\nThe largest amount of water.\n\n### Constraints\n\n- 2 <= n <= 200000\n- 0 <= height <= 10^4",
    "samples": [
      {
        "input": "9\n1 8 6 2 5 4 8 3 7",
        "expected": "49"
      },
      {
        "input": "2\n1 1",
        "expected": "1"
      }
    ],
    "hints": [
      "Start with the widest pair.",
      "Moving the taller wall inward can never help, so move the shorter one."
    ]
  },
  {
    "id": "q15",
    "title": "Trapped Rain",
    "patternId": "p-two-pointers",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "The heights describe a row of bars, each one unit wide. After heavy rain, how many units of water are trapped between the bars?\n\n### Input format\n\nThe first line contains n.\nThe second line contains n heights.\n\n### Output format\n\nThe total trapped water.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 0 <= height <= 10^5",
    "samples": [
      {
        "input": "12\n0 1 0 2 1 0 1 3 2 1 2 1",
        "expected": "6"
      },
      {
        "input": "6\n4 2 0 3 2 5",
        "expected": "9"
      }
    ],
    "hints": [
      "Water above a bar is limited by the shorter of the tallest bar on its left and on its right.",
      "With two pointers you always know which side is the limit."
    ]
  },
  {
    "id": "q16",
    "title": "Largest Series Product",
    "patternId": "p-sliding-window",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Given a string of digits and a span k, look at every run of k adjacent digits and multiply them together. Print the largest product.\n\n### Input format\n\nThe first line contains the digit string.\nThe second line contains k.\n\n### Output format\n\nThe largest product.\n\n### Constraints\n\n- 1 <= k <= length <= 1000\n- The string contains only digits 0-9.\n\nAdapted from the Exercism exercise \"Largest Series Product\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "63915\n3",
        "expected": "162"
      },
      {
        "input": "1027839564\n3",
        "expected": "270"
      }
    ],
    "hints": [
      "There are length - k + 1 windows.",
      "A zero inside a window makes its product zero."
    ]
  },
  {
    "id": "q17",
    "title": "Best Window Sum",
    "patternId": "p-sliding-window",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Find the largest sum of k consecutive elements.\n\n### Input format\n\nThe first line contains n and k.\nThe second line contains n integers.\n\n### Output format\n\nThe largest sum.\n\n### Constraints\n\n- 1 <= k <= n <= 200000\n- -10^4 <= a[i] <= 10^4",
    "samples": [
      {
        "input": "6 4\n1 12 -5 -6 50 3",
        "expected": "51"
      },
      {
        "input": "1 1\n5",
        "expected": "5"
      }
    ],
    "hints": [
      "Moving the window one step adds one element and removes one.",
      "You never need to re-add the whole window."
    ]
  },
  {
    "id": "q18",
    "title": "Longest Unique Run",
    "patternId": "p-sliding-window",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Find the length of the longest substring in which no character appears twice.\n\n### Input format\n\nA single line of text.\n\n### Output format\n\nThe length.\n\n### Constraints\n\n- 1 <= length <= 100000\n- Printable ASCII characters only.",
    "samples": [
      {
        "input": "abcabcbb",
        "expected": "3"
      },
      {
        "input": "pwwkew",
        "expected": "3"
      }
    ],
    "hints": [
      "Grow the window on the right; shrink it on the left when a character repeats.",
      "Remember where each character was last seen."
    ]
  },
  {
    "id": "q19",
    "title": "Shortest Sum Window",
    "patternId": "p-sliding-window",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "All numbers are positive. Find the length of the shortest contiguous run whose sum is at least the target.\n\n### Input format\n\nThe first line contains n and target.\nThe second line contains n positive integers.\n\n### Output format\n\nThe shortest length, or 0 if no run is long enough.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 1 <= a[i] <= 10^4\n- 1 <= target <= 10^9",
    "samples": [
      {
        "input": "6 7\n2 3 1 2 4 3",
        "expected": "2"
      },
      {
        "input": "3 11\n1 1 1",
        "expected": "0"
      }
    ],
    "hints": [
      "Because every number is positive, shrinking the window always lowers the sum.",
      "Shrink from the left for as long as the sum still meets the target."
    ]
  },
  {
    "id": "q20",
    "title": "Smallest Covering Window",
    "patternId": "p-sliding-window",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "Find the shortest substring of s that contains every character of t, counting repeats. If several are equally short, print the one that starts first.\n\n### Input format\n\nThe first line contains s.\nThe second line contains t.\n\n### Output format\n\nThe window, or - if none exists.\n\n### Constraints\n\n- 1 <= |s|, |t| <= 100000\n- Both strings contain only letters.",
    "samples": [
      {
        "input": "ADOBECODEBANC\nABC",
        "expected": "BANC"
      },
      {
        "input": "a\naa",
        "expected": "-"
      }
    ],
    "hints": [
      "Count what you still need from t.",
      "Once the window covers t, shrink it from the left until it stops covering."
    ]
  },
  {
    "id": "q21",
    "title": "Isogram",
    "patternId": "p-hashing",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "An isogram is a word or phrase with no repeating letter. Spaces and hyphens may repeat, and case does not matter. Decide whether the line is an isogram.\n\n### Input format\n\nA single line of text.\n\n### Output format\n\nyes or no.\n\n### Constraints\n\n- 1 <= length <= 100000\n\nAdapted from the Exercism exercise \"Isogram\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "six-year-old",
        "expected": "yes"
      },
      {
        "input": "isograms",
        "expected": "no"
      }
    ],
    "hints": [
      "Keep a set of letters seen so far.",
      "Lowercase before checking."
    ]
  },
  {
    "id": "q22",
    "title": "Anagram Finder",
    "patternId": "p-hashing",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Given a target word and a list of candidates, find the candidates that are anagrams of the target. Case does not matter, and a word is not its own anagram.\n\n### Input format\n\nThe first line contains the target.\nThe second line contains n.\nThe third line contains n space-separated candidates.\n\n### Output format\n\nThe matching candidates in input order, space-separated, or none.\n\n### Constraints\n\n- 1 <= n <= 10000\n- Words contain only A-Z and a-z.\n\nAdapted from the Exercism exercise \"Anagram\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "stone\n6\nstone tones banana tons notes Seton",
        "expected": "tones notes Seton"
      },
      {
        "input": "master\n3\nstream pigeon maters",
        "expected": "stream maters"
      }
    ],
    "hints": [
      "Two words are anagrams when their sorted lowercase letters match.",
      "Compare lowercase forms to rule out the word itself."
    ]
  },
  {
    "id": "q23",
    "title": "Pair With Target",
    "patternId": "p-hashing",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Find two different positions in an unsorted array whose values add up to the target. Exactly one such pair exists.\n\n### Input format\n\nThe first line contains n and target.\nThe second line contains n integers.\n\n### Output format\n\nThe two positions, 1-indexed and in increasing order.\n\n### Constraints\n\n- 2 <= n <= 200000\n- -10^9 <= a[i], target <= 10^9",
    "samples": [
      {
        "input": "4 9\n2 7 11 15",
        "expected": "1 2"
      },
      {
        "input": "3 6\n3 2 4",
        "expected": "2 3"
      }
    ],
    "hints": [
      "For each value, the partner you need is target minus that value.",
      "Store values you have already passed in a map from value to position."
    ]
  },
  {
    "id": "q24",
    "title": "Group the Anagrams",
    "patternId": "p-hashing",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Group words that are anagrams of each other.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n space-separated lowercase words.\n\n### Output format\n\nOne group per line, words space-separated in input order. Groups are ordered by where their first word appears.\n\n### Constraints\n\n- 1 <= n <= 10000\n- 1 <= word length <= 100",
    "samples": [
      {
        "input": "6\neat tea tan ate nat bat",
        "expected": "eat tea ate\ntan nat\nbat"
      },
      {
        "input": "1\na",
        "expected": "a"
      }
    ],
    "hints": [
      "Anagrams share the same sorted letters.",
      "Use that sorted form as a map key."
    ]
  },
  {
    "id": "q25",
    "title": "Longest Consecutive Run",
    "patternId": "p-hashing",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Find the length of the longest set of values that form consecutive integers, such as 4, 5, 6, 7. The values can appear anywhere in the array.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers.\n\n### Output format\n\nThe length of the longest run.\n\n### Constraints\n\n- 1 <= n <= 200000\n- -10^9 <= a[i] <= 10^9",
    "samples": [
      {
        "input": "6\n100 4 200 1 3 2",
        "expected": "4"
      },
      {
        "input": "10\n0 3 7 2 5 8 4 6 0 1",
        "expected": "9"
      }
    ],
    "hints": [
      "Put every value in a set.",
      "Only start counting from a value whose predecessor is missing."
    ]
  },
  {
    "id": "q26",
    "title": "Fast Power",
    "patternId": "p-recursion",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Compute a raised to the power b, modulo 1000000007.\n\n### Input format\n\nTwo integers a and b.\n\n### Output format\n\na^b mod 1000000007.\n\n### Constraints\n\n- 0 <= a <= 10^9\n- 0 <= b <= 10^18",
    "samples": [
      {
        "input": "2 10",
        "expected": "1024"
      },
      {
        "input": "3 1000000000000",
        "expected": "570188345"
      }
    ],
    "hints": [
      "a^b is (a^(b/2))^2, times one more a when b is odd.",
      "That halves b on every call, so the depth is about 60."
    ]
  },
  {
    "id": "q27",
    "title": "Killer Cage Combinations",
    "patternId": "p-recursion",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "In Killer Sudoku, a cage of size k must contain k different digits from 1 to 9 that add up to the cage total. Some digits may be ruled out already. List every valid combination.\n\n### Input format\n\nThe first line contains the total s and the cage size k.\nThe second line contains m followed by m excluded digits (m may be 0).\n\n### Output format\n\nEach combination as a string of digits in increasing order, one per line, sorted. Print none if there are none.\n\n### Constraints\n\n- 1 <= k <= 9\n- 1 <= s <= 45\n\nAdapted from the Exercism exercise \"Killer Sudoku Helper\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "10 2\n0",
        "expected": "19\n28\n37\n46"
      },
      {
        "input": "10 2\n1 1",
        "expected": "28\n37\n46"
      }
    ],
    "hints": [
      "Choose digits in increasing order so each combination is built once.",
      "Stop early when the running sum passes the total."
    ]
  },
  {
    "id": "q28",
    "title": "All Orderings",
    "patternId": "p-recursion",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Print every ordering of n distinct integers.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n distinct integers.\n\n### Output format\n\nEvery permutation on its own line, space-separated, in lexicographic order.\n\n### Constraints\n\n- 1 <= n <= 7",
    "samples": [
      {
        "input": "3\n1 2 3",
        "expected": "1 2 3\n1 3 2\n2 1 3\n2 3 1\n3 1 2\n3 2 1"
      },
      {
        "input": "2\n5 -1",
        "expected": "-1 5\n5 -1"
      }
    ],
    "hints": [
      "Sort first, then pick the next unused number at each level.",
      "Undo the pick when you return."
    ]
  },
  {
    "id": "q29",
    "title": "Balanced Bracket Strings",
    "patternId": "p-recursion",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Print every string of n opening and n closing round brackets that is correctly balanced.\n\n### Input format\n\nA single integer n.\n\n### Output format\n\nEvery balanced string on its own line, in lexicographic order where ( comes before ).\n\n### Constraints\n\n- 1 <= n <= 10",
    "samples": [
      {
        "input": "3",
        "expected": "((()))\n(()())\n(())()\n()(())\n()()()"
      },
      {
        "input": "1",
        "expected": "()"
      }
    ],
    "hints": [
      "You may add ( while you have any left.",
      "You may add ) only while it would not close more than you opened."
    ]
  },
  {
    "id": "q30",
    "title": "Peaceful Queens",
    "patternId": "p-recursion",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "Count the ways to place n queens on an n by n chessboard so that no two attack each other.\n\n### Input format\n\nA single integer n.\n\n### Output format\n\nThe number of placements.\n\n### Constraints\n\n- 1 <= n <= 11",
    "samples": [
      {
        "input": "4",
        "expected": "2"
      },
      {
        "input": "8",
        "expected": "92"
      }
    ],
    "hints": [
      "Place one queen per row.",
      "Track used columns and both diagonals so each check is constant time."
    ]
  },
  {
    "id": "q31",
    "title": "Reverse the List",
    "patternId": "p-linked-lists",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Reverse a singly linked list. The list is given as its values from head to tail. Build a singly linked list from them and solve it by moving pointers, not by indexing into an array.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers, head first.\n\n### Output format\n\nThe reversed list, space-separated.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "5\n1 2 3 4 5",
        "expected": "5 4 3 2 1"
      },
      {
        "input": "1\n7",
        "expected": "7"
      }
    ],
    "hints": [
      "Walk the list once, pointing each node back at the one before it.",
      "Keep three references: previous, current and next."
    ]
  },
  {
    "id": "q32",
    "title": "Merge Sorted Lists",
    "patternId": "p-linked-lists",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Merge two sorted linked lists into one sorted list by relinking their nodes. The list is given as its values from head to tail. Build a singly linked list from them and solve it by moving pointers, not by indexing into an array.\n\n### Input format\n\nThe first line contains n followed by n sorted integers.\nThe second line contains m followed by m sorted integers.\n\n### Output format\n\nThe merged list, space-separated.\n\n### Constraints\n\n- 1 <= n, m <= 100000",
    "samples": [
      {
        "input": "3 1 2 4\n3 1 3 4",
        "expected": "1 1 2 3 4 4"
      },
      {
        "input": "1 5\n2 1 9",
        "expected": "1 5 9"
      }
    ],
    "hints": [
      "A dummy head node removes the special case for the first node.",
      "Always attach the smaller of the two current heads."
    ]
  },
  {
    "id": "q33",
    "title": "Remove Kth From the End",
    "patternId": "p-linked-lists",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Remove the k-th node counted from the end of the list, in one pass. The list is given as its values from head to tail. Build a singly linked list from them and solve it by moving pointers, not by indexing into an array.\n\n### Input format\n\nThe first line contains n and k.\nThe second line contains n integers.\n\n### Output format\n\nThe remaining list, space-separated, or empty if nothing is left.\n\n### Constraints\n\n- 1 <= k <= n <= 200000",
    "samples": [
      {
        "input": "5 2\n1 2 3 4 5",
        "expected": "1 2 3 5"
      },
      {
        "input": "1 1\n1",
        "expected": "empty"
      }
    ],
    "hints": [
      "Send a lead pointer k nodes ahead.",
      "When the lead reaches the end, the trailing pointer sits just before the node to remove."
    ]
  },
  {
    "id": "q34",
    "title": "Where the Loop Starts",
    "patternId": "p-linked-lists",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Nodes are numbered 0 to n-1 and each points to a next node, or to -1 for the end. Starting from node 0, follow the next pointers. If you enter a loop, print the node where the loop begins. Solve it with constant extra memory.\n\n### Input format\n\nThe first line contains n.\nThe second line contains next[0] ... next[n-1].\n\n### Output format\n\nThe first node of the loop, or -1 if the walk ends.\n\n### Constraints\n\n- 1 <= n <= 200000\n- -1 <= next[i] < n",
    "samples": [
      {
        "input": "4\n1 2 3 1",
        "expected": "1"
      },
      {
        "input": "3\n1 2 -1",
        "expected": "-1"
      }
    ],
    "hints": [
      "A slow and a fast pointer meet somewhere inside any loop.",
      "After they meet, restart one at the head and move both one step at a time."
    ]
  },
  {
    "id": "q35",
    "title": "Reverse in Groups",
    "patternId": "p-linked-lists",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "Reverse the nodes of the list k at a time. If fewer than k nodes remain at the end, leave them as they are. The list is given as its values from head to tail. Build a singly linked list from them and solve it by moving pointers, not by indexing into an array.\n\n### Input format\n\nThe first line contains n and k.\nThe second line contains n integers.\n\n### Output format\n\nThe resulting list, space-separated.\n\n### Constraints\n\n- 1 <= k <= n <= 200000",
    "samples": [
      {
        "input": "5 2\n1 2 3 4 5",
        "expected": "2 1 4 3 5"
      },
      {
        "input": "5 3\n1 2 3 4 5",
        "expected": "3 2 1 4 5"
      }
    ],
    "hints": [
      "First check that k nodes remain before reversing a group.",
      "Keep a pointer to the tail of the previous group so you can connect the next one."
    ]
  },
  {
    "id": "q36",
    "title": "Matching Brackets",
    "patternId": "p-stacks",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Check that every bracket, brace and parenthesis in the line is matched and correctly nested. Ignore all other characters.\n\n### Input format\n\nA single line of text.\n\n### Output format\n\nyes or no.\n\n### Constraints\n\n- 1 <= length <= 200000\n\nAdapted from the Exercism exercise \"Matching Brackets\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "{what is (42)}?",
        "expected": "yes"
      },
      {
        "input": "[text}",
        "expected": "no"
      }
    ],
    "hints": [
      "Push each opener.",
      "Each closer must match the opener on top of the stack."
    ]
  },
  {
    "id": "q37",
    "title": "Next Greater Element",
    "patternId": "p-stacks",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "For each element, find the first element to its right that is strictly greater.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers.\n\n### Output format\n\nn space-separated values, using -1 where there is no greater element.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "4\n4 5 2 25",
        "expected": "5 25 25 -1"
      },
      {
        "input": "4\n13 7 6 12",
        "expected": "-1 12 12 -1"
      }
    ],
    "hints": [
      "Keep a stack of positions still waiting for their answer.",
      "A new value answers every smaller value on top of the stack."
    ]
  },
  {
    "id": "q38",
    "title": "Postfix Calculator",
    "patternId": "p-stacks",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Evaluate an expression written in postfix (reverse Polish) notation. The operators are + - * and /. Division truncates toward zero.\n\n### Input format\n\nA single line of space-separated tokens.\n\n### Output format\n\nThe value of the expression.\n\n### Constraints\n\n- 1 <= tokens <= 10000\n- The expression is valid and never divides by zero.\n- All intermediate values fit in a 32-bit signed integer.",
    "samples": [
      {
        "input": "2 1 + 3 *",
        "expected": "9"
      },
      {
        "input": "4 13 5 / +",
        "expected": "6"
      }
    ],
    "hints": [
      "Numbers go on the stack.",
      "An operator pops two values; the first one popped is the right operand."
    ]
  },
  {
    "id": "q39",
    "title": "Days Until Warmer",
    "patternId": "p-stacks",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Given daily temperatures, for each day print how many days you wait until a strictly warmer day. Print 0 if no warmer day comes.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n temperatures.\n\n### Output format\n\nn space-separated integers.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 30 <= temperature <= 100",
    "samples": [
      {
        "input": "8\n73 74 75 71 69 72 76 73",
        "expected": "1 1 4 2 1 1 0 0"
      },
      {
        "input": "4\n30 40 50 60",
        "expected": "1 1 1 0"
      }
    ],
    "hints": [
      "This is the next greater element, reported as a distance.",
      "Store days on the stack, not temperatures."
    ]
  },
  {
    "id": "q40",
    "title": "Largest Rectangle",
    "patternId": "p-stacks",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "Bars of width one stand side by side with the given heights. Find the area of the largest rectangle that fits entirely inside the bars.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n heights.\n\n### Output format\n\nThe largest area.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 0 <= height <= 10^4",
    "samples": [
      {
        "input": "6\n2 1 5 6 2 3",
        "expected": "10"
      },
      {
        "input": "2\n2 4",
        "expected": "4"
      }
    ],
    "hints": [
      "For each bar, find how far it can stretch left and right before hitting a shorter bar.",
      "A stack of increasing heights gives both edges in one pass."
    ]
  },
  {
    "id": "q41",
    "title": "Recent Calls",
    "patternId": "p-queues",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Calls arrive at strictly increasing times, in milliseconds. After each call, print how many calls happened in the last 3000 ms, counting the current call. That is, calls with time in [t - 3000, t].\n\n### Input format\n\nThe first line contains n.\nThe second line contains n increasing times.\n\n### Output format\n\nn space-separated counts.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 1 <= t <= 10^9",
    "samples": [
      {
        "input": "4\n1 100 3001 3002",
        "expected": "1 2 3 3"
      },
      {
        "input": "3\n5 6 10000",
        "expected": "1 2 1"
      }
    ],
    "hints": [
      "Keep the recent times in a queue.",
      "Drop times from the front once they are too old."
    ]
  },
  {
    "id": "q42",
    "title": "Circle Elimination",
    "patternId": "p-queues",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "n people numbered 1 to n stand in a circle. Counting starts at person 1; every k-th person counted leaves the circle, and counting continues with the next person. Print the order in which people leave.\n\n### Input format\n\nTwo integers n and k.\n\n### Output format\n\nThe leaving order, space-separated.\n\n### Constraints\n\n- 1 <= n <= 5000\n- 1 <= k <= 10^6",
    "samples": [
      {
        "input": "7 3",
        "expected": "3 6 2 7 5 1 4"
      },
      {
        "input": "5 1",
        "expected": "1 2 3 4 5"
      }
    ],
    "hints": [
      "Put everyone in a queue.",
      "Move k-1 people from the front to the back, then remove the next one."
    ]
  },
  {
    "id": "q43",
    "title": "Circular Buffer",
    "patternId": "p-queues",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Simulate a circular buffer of fixed capacity. The commands are: write x adds x unless the buffer is full; overwrite x adds x, replacing the oldest value if the buffer is full; read removes and prints the oldest value; clear empties the buffer.\n\n### Input format\n\nThe first line contains capacity and q.\nThe next q lines each contain a command.\n\n### Output format\n\nFor every read, print the value or empty. For every write into a full buffer, print full.\n\n### Constraints\n\n- 1 <= capacity <= 100000\n- 1 <= q <= 200000\n\nAdapted from the Exercism exercise \"Circular Buffer\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "2 6\nwrite 1\nwrite 2\nwrite 3\nread\noverwrite 4\nread",
        "expected": "full\n1\n2"
      },
      {
        "input": "1 3\nread\nwrite 5\nread",
        "expected": "empty\n5"
      }
    ],
    "hints": [
      "A deque already behaves like a buffer that grows at the back and empties from the front.",
      "Overwrite on a full buffer is a read you do not print, then a write."
    ]
  },
  {
    "id": "q44",
    "title": "Double-Ended Queue",
    "patternId": "p-queues",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Start with an empty deque and apply the commands: push_front x, push_back x, pop_front and pop_back. Print every popped value.\n\n### Input format\n\nThe first line contains q.\nThe next q lines each contain a command.\n\n### Output format\n\nFor each pop, print the value, or empty if the deque is empty.\n\n### Constraints\n\n- 1 <= q <= 200000",
    "samples": [
      {
        "input": "5\npush_back 1\npush_front 2\npop_back\npop_back\npop_front",
        "expected": "1\n2\nempty"
      },
      {
        "input": "3\npush_front 9\npush_front 8\npop_back",
        "expected": "9"
      }
    ],
    "hints": [
      "A doubly linked list or a ring array both give O(1) at each end.",
      "Check for empty before every pop."
    ]
  },
  {
    "id": "q45",
    "title": "Window Maximum",
    "patternId": "p-queues",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "For every window of k consecutive elements, print its maximum.\n\n### Input format\n\nThe first line contains n and k.\nThe second line contains n integers.\n\n### Output format\n\nn - k + 1 space-separated maximums.\n\n### Constraints\n\n- 1 <= k <= n <= 200000",
    "samples": [
      {
        "input": "8 3\n1 3 -1 -3 5 3 6 7",
        "expected": "3 3 5 5 6 7"
      },
      {
        "input": "1 1\n4",
        "expected": "4"
      }
    ],
    "hints": [
      "Keep positions in a deque with their values decreasing from front to back.",
      "Drop the front when it leaves the window, and drop smaller values from the back when a new one arrives."
    ]
  },
  {
    "id": "q46",
    "title": "Binary Search",
    "patternId": "p-binary-search",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Find the position of a value in a sorted array of distinct integers by repeatedly halving the range you search.\n\n### Input format\n\nThe first line contains n and x.\nThe second line contains n sorted, distinct integers.\n\n### Output format\n\nThe 0-indexed position of x, or -1 if it is absent.\n\n### Constraints\n\n- 1 <= n <= 200000\n\nAdapted from the Exercism exercise \"Binary Search\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "7 23\n4 8 12 16 23 28 32",
        "expected": "4"
      },
      {
        "input": "3 5\n1 3 7",
        "expected": "-1"
      }
    ],
    "hints": [
      "Compare x with the middle element and keep only the half that can contain it.",
      "Stop when the range is empty."
    ]
  },
  {
    "id": "q47",
    "title": "Insert Position",
    "patternId": "p-binary-search",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Find the position where x is, or where it would be inserted to keep the sorted array sorted.\n\n### Input format\n\nThe first line contains n and x.\nThe second line contains n sorted, distinct integers.\n\n### Output format\n\nA 0-indexed position between 0 and n.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "4 5\n1 3 5 6",
        "expected": "2"
      },
      {
        "input": "4 7\n1 3 5 6",
        "expected": "4"
      }
    ],
    "hints": [
      "You want the first element that is not smaller than x.",
      "Keep the invariant: everything left of lo is smaller than x."
    ]
  },
  {
    "id": "q48",
    "title": "First and Last",
    "patternId": "p-binary-search",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "A sorted array may contain repeats. Find the first and last positions of x.\n\n### Input format\n\nThe first line contains n and x.\nThe second line contains n sorted integers.\n\n### Output format\n\nTwo 0-indexed positions, or -1 -1 if x is absent.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "6 8\n5 7 7 8 8 10",
        "expected": "3 4"
      },
      {
        "input": "6 6\n5 7 7 8 8 10",
        "expected": "-1 -1"
      }
    ],
    "hints": [
      "Run two binary searches: one for the first position, one for the last.",
      "When you find x, keep searching instead of stopping."
    ]
  },
  {
    "id": "q49",
    "title": "Rotated Minimum",
    "patternId": "p-binary-search",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "A sorted array of distinct integers was rotated at an unknown point, for example 3 4 5 1 2. Find its smallest element in logarithmic time.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers.\n\n### Output format\n\nThe minimum.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "5\n3 4 5 1 2",
        "expected": "1"
      },
      {
        "input": "4\n11 13 15 17",
        "expected": "11"
      }
    ],
    "hints": [
      "Compare the middle element with the last element.",
      "That tells you which half the drop is in."
    ]
  },
  {
    "id": "q50",
    "title": "Eating Speed",
    "patternId": "p-binary-search",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "There are n piles of bananas. Each hour you pick one pile and eat up to k bananas from it. Find the smallest whole number k that lets you finish every pile within h hours.\n\n### Input format\n\nThe first line contains n and h.\nThe second line contains n pile sizes.\n\n### Output format\n\nThe minimum speed k.\n\n### Constraints\n\n- 1 <= n <= h <= 10^9 and n <= 100000\n- 1 <= pile <= 10^9",
    "samples": [
      {
        "input": "4 8\n3 6 7 11",
        "expected": "4"
      },
      {
        "input": "5 5\n30 11 23 4 20",
        "expected": "30"
      }
    ],
    "hints": [
      "If speed k works, every faster speed also works.",
      "Binary search on k, and count hours with ceiling division."
    ]
  },
  {
    "id": "q51",
    "title": "Sort by Frequency",
    "patternId": "p-sorting",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Sort the numbers so that more frequent values come first. Values with the same frequency are ordered from smallest to largest.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers.\n\n### Output format\n\nThe sorted numbers, space-separated.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "6\n4 6 2 6 4 4",
        "expected": "4 4 4 6 6 2"
      },
      {
        "input": "4\n3 1 2 1",
        "expected": "1 1 2 3"
      }
    ],
    "hints": [
      "Count first.",
      "Sort with a key of (negative count, value)."
    ]
  },
  {
    "id": "q52",
    "title": "Merge Intervals",
    "patternId": "p-sorting",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Merge all overlapping intervals. Intervals that touch at an endpoint also merge.\n\n### Input format\n\nThe first line contains n.\nThe next n lines each contain start and end.\n\n### Output format\n\nThe merged intervals, one per line, sorted by start.\n\n### Constraints\n\n- 1 <= n <= 100000\n- 0 <= start <= end <= 10^9",
    "samples": [
      {
        "input": "4\n1 3\n2 6\n8 10\n15 18",
        "expected": "1 6\n8 10\n15 18"
      },
      {
        "input": "2\n1 4\n4 5",
        "expected": "1 5"
      }
    ],
    "hints": [
      "Sort by start.",
      "Each interval either extends the last merged one or starts a new one."
    ]
  },
  {
    "id": "q53",
    "title": "Fewest Arrows",
    "patternId": "p-sorting",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Balloons are stretched along a line, each covering an interval. An arrow shot at position x bursts every balloon whose interval contains x. Find the fewest arrows that burst every balloon.\n\n### Input format\n\nThe first line contains n.\nThe next n lines each contain start and end.\n\n### Output format\n\nThe minimum number of arrows.\n\n### Constraints\n\n- 1 <= n <= 100000\n- -10^9 <= start <= end <= 10^9",
    "samples": [
      {
        "input": "4\n10 16\n2 8\n1 6\n7 12",
        "expected": "2"
      },
      {
        "input": "4\n1 2\n3 4\n5 6\n7 8",
        "expected": "4"
      }
    ],
    "hints": [
      "Sort by end.",
      "Shoot at the end of the first balloon not yet burst."
    ]
  },
  {
    "id": "q54",
    "title": "Jump Reach",
    "patternId": "p-sorting",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "You stand on the first cell. The value in each cell is the furthest you may jump forward from it. Decide whether you can reach the last cell.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n non-negative integers.\n\n### Output format\n\nyes or no.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 0 <= a[i] <= 10^5",
    "samples": [
      {
        "input": "5\n2 3 1 1 4",
        "expected": "yes"
      },
      {
        "input": "5\n3 2 1 0 4",
        "expected": "no"
      }
    ],
    "hints": [
      "Track the furthest cell reachable so far.",
      "If you ever stand beyond it, you are stuck."
    ]
  },
  {
    "id": "q55",
    "title": "Sweets in a Line",
    "patternId": "p-sorting",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "Children stand in a line, each with a rating. Give every child at least one sweet, and give each child more sweets than any neighbour with a lower rating. Find the fewest sweets needed.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n ratings.\n\n### Output format\n\nThe minimum total.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 0 <= rating <= 10^9",
    "samples": [
      {
        "input": "3\n1 0 2",
        "expected": "5"
      },
      {
        "input": "3\n1 2 2",
        "expected": "4"
      }
    ],
    "hints": [
      "Satisfy left neighbours in one pass and right neighbours in another.",
      "Take the larger of the two requirements for each child."
    ]
  },
  {
    "id": "q56",
    "title": "Binary Search Tree",
    "patternId": "p-trees",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Insert the numbers, in the given order, into an empty binary search tree. A value less than or equal to a node goes into its left subtree; a greater value goes right. Print the tree's in-order and pre-order traversals.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers.\n\n### Output format\n\nTwo lines: the in-order traversal, then the pre-order traversal.\n\n### Constraints\n\n- 1 <= n <= 2000\n\nAdapted from the Exercism exercise \"Binary Search Tree\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "5\n4 2 6 3 1",
        "expected": "1 2 3 4 6\n4 2 1 3 6"
      },
      {
        "input": "3\n2 2 1",
        "expected": "1 2 2\n2 2 1"
      }
    ],
    "hints": [
      "Insertion walks down from the root, choosing left or right at each node.",
      "In-order of a BST is always sorted."
    ]
  },
  {
    "id": "q57",
    "title": "Tree Depth",
    "patternId": "p-trees",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Find the number of nodes on the longest path from the root down to a leaf. The tree is given in level order, with N marking a missing child.\n\n### Input format\n\nA single line of level-order tokens.\n\n### Output format\n\nThe depth, or 0 for an empty tree.\n\n### Constraints\n\n- 0 <= nodes <= 100000",
    "samples": [
      {
        "input": "3 9 20 N N 15 7",
        "expected": "3"
      },
      {
        "input": "1 N 2",
        "expected": "2"
      }
    ],
    "hints": [
      "The depth of a tree is one more than the deeper of its two subtrees.",
      "Or count levels with a breadth-first walk."
    ]
  },
  {
    "id": "q58",
    "title": "Level by Level",
    "patternId": "p-trees",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Print the values of the tree one level at a time, left to right. The tree is given in level order, with N marking a missing child.\n\n### Input format\n\nA single line of level-order tokens (the root is never N).\n\n### Output format\n\nOne line per level.\n\n### Constraints\n\n- 1 <= nodes <= 100000",
    "samples": [
      {
        "input": "3 9 20 N N 15 7",
        "expected": "3\n9 20\n15 7"
      },
      {
        "input": "1 2 3 4 N N 5",
        "expected": "1\n2 3\n4 5"
      }
    ],
    "hints": [
      "Use a queue.",
      "Process exactly the nodes that were in the queue when the level started."
    ]
  },
  {
    "id": "q59",
    "title": "Rebuild From Traversals",
    "patternId": "p-trees",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "A binary tree with distinct labels is described by its pre-order and in-order traversals. Rebuild it and print its post-order traversal.\n\n### Input format\n\nThe first line contains n.\nThe second line contains the pre-order labels.\nThe third line contains the in-order labels.\n\n### Output format\n\nThe post-order traversal, space-separated.\n\n### Constraints\n\n- 1 <= n <= 100000\n- Labels are distinct lowercase words.\n\nAdapted from the Exercism exercise \"Satellite\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "5\na i x f r\ni a f x r",
        "expected": "i f r x a"
      },
      {
        "input": "1\nz\nz",
        "expected": "z"
      }
    ],
    "hints": [
      "The first pre-order label is the root.",
      "Its position in the in-order list splits the left subtree from the right."
    ]
  },
  {
    "id": "q60",
    "title": "Best Path Sum",
    "patternId": "p-trees",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "A path is any sequence of nodes connected by edges, used at most once each. It does not need to pass through the root. Find the largest possible sum of node values on a non-empty path. The tree is given in level order, with N marking a missing child.\n\n### Input format\n\nA single line of level-order tokens (the root is never N).\n\n### Output format\n\nThe largest path sum.\n\n### Constraints\n\n- 1 <= nodes <= 100000\n- -1000 <= value <= 1000",
    "samples": [
      {
        "input": "-10 9 20 N N 15 7",
        "expected": "42"
      },
      {
        "input": "1 2 3",
        "expected": "6"
      }
    ],
    "hints": [
      "At each node, compute the best path that goes down from it into one side.",
      "The best path that bends at this node uses both sides, ignoring negative ones."
    ]
  },
  {
    "id": "q61",
    "title": "Smash the Stones",
    "patternId": "p-heap",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "Repeatedly take the two heaviest stones and smash them together. Equal stones both disappear; otherwise the lighter one disappears and the heavier one loses the lighter one's weight. Print the weight of the last stone, or 0 if none remain.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n weights.\n\n### Output format\n\nThe weight of the last stone, or 0.\n\n### Constraints\n\n- 1 <= n <= 100000\n- 1 <= weight <= 10^9",
    "samples": [
      {
        "input": "6\n2 7 4 1 8 1",
        "expected": "1"
      },
      {
        "input": "2\n3 3",
        "expected": "0"
      }
    ],
    "hints": [
      "A max-heap always hands you the two heaviest stones.",
      "Push the leftover stone back in."
    ]
  },
  {
    "id": "q62",
    "title": "Kth Largest",
    "patternId": "p-heap",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Find the k-th largest value in the array, counting repeats.\n\n### Input format\n\nThe first line contains n and k.\nThe second line contains n integers.\n\n### Output format\n\nThe k-th largest value.\n\n### Constraints\n\n- 1 <= k <= n <= 200000",
    "samples": [
      {
        "input": "6 2\n3 2 1 5 6 4",
        "expected": "5"
      },
      {
        "input": "9 4\n3 2 3 1 2 4 5 5 6",
        "expected": "4"
      }
    ],
    "hints": [
      "Keep a min-heap of the k largest values seen so far.",
      "Its top is the answer."
    ]
  },
  {
    "id": "q63",
    "title": "Top K Frequent",
    "patternId": "p-heap",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Print the k values that appear most often. Break ties in frequency by the smaller value.\n\n### Input format\n\nThe first line contains n and k.\nThe second line contains n integers.\n\n### Output format\n\nk values from most to least frequent, space-separated.\n\n### Constraints\n\n- 1 <= k <= number of distinct values\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "6 2\n1 1 1 2 2 3",
        "expected": "1 2"
      },
      {
        "input": "5 2\n4 4 5 5 6",
        "expected": "4 5"
      }
    ],
    "hints": [
      "Count with a hash map.",
      "A heap of size k over (count, value) avoids sorting everything."
    ]
  },
  {
    "id": "q64",
    "title": "Rope Joining",
    "patternId": "p-heap",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Join n ropes into one. Joining two ropes costs the sum of their lengths. Find the smallest total cost.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n lengths.\n\n### Output format\n\nThe minimum total cost.\n\n### Constraints\n\n- 1 <= n <= 200000\n- 1 <= length <= 10^6",
    "samples": [
      {
        "input": "4\n4 3 2 6",
        "expected": "29"
      },
      {
        "input": "1\n5",
        "expected": "0"
      }
    ],
    "hints": [
      "Short ropes should be joined first, because they get counted again in later joins.",
      "A min-heap gives the two shortest ropes each time."
    ]
  },
  {
    "id": "q65",
    "title": "Running Median",
    "patternId": "p-heap",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "Numbers arrive one at a time. After each one, print the lower median of everything seen so far: the element at position floor((m - 1) / 2) of the sorted list of m numbers, counting from 0.\n\n### Input format\n\nThe first line contains n.\nThe second line contains n integers.\n\n### Output format\n\nn space-separated medians.\n\n### Constraints\n\n- 1 <= n <= 200000",
    "samples": [
      {
        "input": "5\n5 15 1 3 8",
        "expected": "5 5 5 3 5"
      },
      {
        "input": "4\n2 2 2 1",
        "expected": "2 2 2 2"
      }
    ],
    "hints": [
      "Keep the smaller half in a max-heap and the larger half in a min-heap.",
      "Rebalance so the max-heap has the same size or one more."
    ]
  },
  {
    "id": "q66",
    "title": "Count the Islands",
    "patternId": "p-graphs",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "In a grid of land (#) and water (.), an island is a group of land cells connected up, down, left or right. Count the islands.\n\n### Input format\n\nThe first line contains r and c.\nThe next r lines each contain c characters.\n\n### Output format\n\nThe number of islands.\n\n### Constraints\n\n- 1 <= r, c <= 1000",
    "samples": [
      {
        "input": "4 5\n##...\n##...\n..#..\n...##",
        "expected": "3"
      },
      {
        "input": "1 1\n.",
        "expected": "0"
      }
    ],
    "hints": [
      "Every unvisited land cell starts a new island.",
      "Flood it with BFS or DFS so you do not count it again."
    ]
  },
  {
    "id": "q67",
    "title": "Can You Finish",
    "patternId": "p-graphs",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "There are n courses numbered 0 to n-1. A pair a b means course b must be taken before course a. Decide whether all courses can be finished.\n\n### Input format\n\nThe first line contains n and m.\nThe next m lines each contain a pair a b.\n\n### Output format\n\nyes or no.\n\n### Constraints\n\n- 1 <= n <= 100000\n- 0 <= m <= 200000",
    "samples": [
      {
        "input": "2 1\n1 0",
        "expected": "yes"
      },
      {
        "input": "2 2\n1 0\n0 1",
        "expected": "no"
      }
    ],
    "hints": [
      "Courses can be finished exactly when the prerequisite graph has no cycle.",
      "Repeatedly take courses with no remaining prerequisites (Kahn's algorithm)."
    ]
  },
  {
    "id": "q68",
    "title": "Spreading Rot",
    "patternId": "p-graphs",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Each cell of a grid is empty (0), fresh fruit (1) or rotten fruit (2). Every minute, fresh fruit next to rotten fruit (up, down, left or right) becomes rotten. How many minutes until no fresh fruit is left?\n\n### Input format\n\nThe first line contains r and c.\nThe next r lines each contain c digits separated by spaces.\n\n### Output format\n\nThe number of minutes, or -1 if some fruit never rots.\n\n### Constraints\n\n- 1 <= r, c <= 1000",
    "samples": [
      {
        "input": "3 3\n2 1 1\n1 1 0\n0 1 1",
        "expected": "4"
      },
      {
        "input": "3 3\n2 1 1\n0 1 1\n1 0 1",
        "expected": "-1"
      }
    ],
    "hints": [
      "Start a BFS from every rotten fruit at once.",
      "The answer is the number of BFS layers."
    ]
  },
  {
    "id": "q69",
    "title": "Signal Delay",
    "patternId": "p-graphs",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "A network has n nodes numbered 1 to n and m one-way links, each with a travel time. A signal is sent from node s. How long until every node has received it?\n\n### Input format\n\nThe first line contains n, m and s.\nThe next m lines each contain u v w: a link from u to v taking w time.\n\n### Output format\n\nThe time until all nodes have the signal, or -1 if some node never gets it.\n\n### Constraints\n\n- 1 <= n <= 100000\n- 0 <= m <= 200000\n- 0 <= w <= 10^4",
    "samples": [
      {
        "input": "4 3 2\n2 1 1\n2 3 1\n3 4 1",
        "expected": "2"
      },
      {
        "input": "2 1 2\n1 2 1",
        "expected": "-1"
      }
    ],
    "hints": [
      "This is single-source shortest paths with non-negative weights.",
      "Dijkstra's algorithm with a min-heap; the answer is the largest distance."
    ]
  },
  {
    "id": "q70",
    "title": "Two Bucket",
    "patternId": "p-graphs",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "You have two buckets of different sizes and must measure an exact amount. Each action is one of: fill a bucket, empty a bucket, or pour one bucket into the other until the first is empty or the second is full. You must start by filling the named bucket, and after any action you may not be in the state where the starting bucket is empty and the other bucket is full. Find the fewest actions.\n\n### Input format\n\nA single line: size of bucket one, size of bucket two, the goal amount, and which bucket to fill first (one or two).\n\n### Output format\n\nThree values: the number of actions (including the first fill), which bucket holds the goal (one or two), and how much is in the other bucket. Print impossible if the goal cannot be reached.\n\n### Constraints\n\n- 1 <= sizes, goal <= 100\n\nAdapted from the Exercism exercise \"Two Bucket\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "3 5 1 one",
        "expected": "4 one 5"
      },
      {
        "input": "7 11 2 two",
        "expected": "18 two 7"
      }
    ],
    "hints": [
      "Each state is a pair of amounts; actions are edges between states.",
      "Breadth-first search finds the fewest actions."
    ]
  },
  {
    "id": "q71",
    "title": "Climbing Stairs",
    "patternId": "p-dp",
    "difficulty": "EASY",
    "xp": 40,
    "statementMd": "You climb a staircase of n steps, taking either one or two steps at a time. Count the distinct ways to reach the top, modulo 1000000007.\n\n### Input format\n\nA single integer n.\n\n### Output format\n\nThe number of ways modulo 1000000007.\n\n### Constraints\n\n- 1 <= n <= 10^6",
    "samples": [
      {
        "input": "3",
        "expected": "3"
      },
      {
        "input": "45",
        "expected": "836311896"
      }
    ],
    "hints": [
      "The last move was either one step or two.",
      "So ways(n) = ways(n-1) + ways(n-2)."
    ]
  },
  {
    "id": "q72",
    "title": "Change",
    "patternId": "p-dp",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Find the fewest coins that add up to the amount, using any number of each coin value.\n\n### Input format\n\nThe first line contains n and the amount.\nThe second line contains n distinct coin values.\n\n### Output format\n\nThe fewest coins, or -1 if the amount cannot be made.\n\n### Constraints\n\n- 1 <= n <= 100\n- 0 <= amount <= 10^5\n- 1 <= coin <= 10^5\n\nAdapted from the Exercism exercise \"Change\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "5 63\n1 5 10 21 25",
        "expected": "3"
      },
      {
        "input": "2 3\n5 10",
        "expected": "-1"
      }
    ],
    "hints": [
      "Greedy fails here: try 63 with coins 25 and 21.",
      "best[x] = 1 + min over coins c of best[x - c]."
    ]
  },
  {
    "id": "q73",
    "title": "Knapsack",
    "patternId": "p-dp",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Each item has a weight and a value, and you may take each item at most once. Find the largest total value whose total weight fits in the knapsack.\n\n### Input format\n\nThe first line contains n and the capacity W.\nThe next n lines each contain weight and value.\n\n### Output format\n\nThe largest total value.\n\n### Constraints\n\n- 1 <= n <= 1000\n- 1 <= W <= 10^4\n- 1 <= weight, value <= 10^4\n\nAdapted from the Exercism exercise \"Knapsack\" (github.com/exercism/problem-specifications, MIT License).",
    "samples": [
      {
        "input": "4 10\n5 10\n4 40\n6 30\n4 50",
        "expected": "90"
      },
      {
        "input": "1 3\n5 8",
        "expected": "0"
      }
    ],
    "hints": [
      "best[w] is the largest value using capacity w.",
      "Loop w downward so each item is used at most once."
    ]
  },
  {
    "id": "q74",
    "title": "Longest Common Subsequence",
    "patternId": "p-dp",
    "difficulty": "MEDIUM",
    "xp": 70,
    "statementMd": "Find the length of the longest sequence of characters that appears, in order but not necessarily contiguously, in both strings.\n\n### Input format\n\nTwo lines, each containing a lowercase string.\n\n### Output format\n\nThe length.\n\n### Constraints\n\n- 1 <= length <= 3000",
    "samples": [
      {
        "input": "abcde\nace",
        "expected": "3"
      },
      {
        "input": "abc\ndef",
        "expected": "0"
      }
    ],
    "hints": [
      "Compare the last characters of the two prefixes.",
      "If they match, extend the diagonal; otherwise take the better of dropping one character."
    ]
  },
  {
    "id": "q75",
    "title": "Edit Distance",
    "patternId": "p-dp",
    "difficulty": "HARD",
    "xp": 110,
    "statementMd": "Find the fewest single-character insertions, deletions and replacements that turn the first word into the second.\n\n### Input format\n\nTwo lines, each containing a lowercase word.\n\n### Output format\n\nThe edit distance.\n\n### Constraints\n\n- 1 <= length <= 3000",
    "samples": [
      {
        "input": "horse\nros",
        "expected": "3"
      },
      {
        "input": "intention\nexecution",
        "expected": "5"
      }
    ],
    "hints": [
      "dist[i][j] is the answer for the first i and first j characters.",
      "Each cell depends on its left, upper and upper-left neighbours."
    ]
  }
];
