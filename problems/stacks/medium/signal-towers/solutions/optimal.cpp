#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> h(n);
    for (auto &x : h) cin >> x;
    vector<int> stack;
    stack.reserve(n);
    long long lost = 0, total = 0;
    for (int i = n - 1; i >= 0; i--) {
        while (!stack.empty() && h[stack.back()] <= h[i]) stack.pop_back();
        if (!stack.empty()) total += stack.back() - i; else lost++;
        stack.push_back(i);
    }
    cout << lost << ' ' << total << '\n';
}
