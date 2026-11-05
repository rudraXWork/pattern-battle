import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(new BufferedInputStream(System.in));
        int n = sc.nextInt();
        long budget = sc.nextLong();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        int left = 0, right = n - 1;
        long count = 0;
        while (left < right) {
            if ((long) a[left] + a[right] <= budget) {
                count += right - left;
                left++;
            } else right--;
        }
        System.out.println(count);
    }
}
