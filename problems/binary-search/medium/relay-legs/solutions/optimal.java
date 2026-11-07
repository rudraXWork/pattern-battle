import java.io.*;

public class Main {
    // Reads whitespace-separated integers quickly; Scanner is slow for 100000 numbers.
    static final DataInputStream in = new DataInputStream(new BufferedInputStream(System.in, 1 << 16));
    static long next() throws IOException {
        int c = in.read();
        while (c != '-' && (c < '0' || c > '9')) c = in.read();
        boolean neg = c == '-';
        if (neg) c = in.read();
        long v = 0;
        while (c >= '0' && c <= '9') { v = v * 10 + (c - '0'); c = in.read(); }
        return neg ? -v : v;
    }

    static int runnersNeeded(int[] legs, long limit) {
        int runners = 1;
        long current = 0;
        for (int l : legs) {
            if (current + l > limit) { runners++; current = 0; }
            current += l;
        }
        return runners;
    }

    public static void main(String[] args) throws IOException {
        int n = (int) next();
        int k = (int) next();
        int[] legs = new int[n];
        long lo = 0, hi = 0;
        for (int i = 0; i < n; i++) {
            legs[i] = (int) next();
            lo = Math.max(lo, legs[i]);
            hi += legs[i];
        }
        while (lo < hi) {
            long mid = (lo + hi) / 2;
            if (runnersNeeded(legs, mid) <= k) hi = mid; else lo = mid + 1;
        }
        System.out.println(lo);
    }
}
