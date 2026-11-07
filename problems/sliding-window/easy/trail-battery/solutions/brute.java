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

    public static void main(String[] args) throws IOException {
        int n = (int) next();
        long energy = next();
        long[] d = new long[n];
        for (int i = 0; i < n; i++) d[i] = next();
        int best = 0;
        for (int i = 0; i < n; i++) {
            long used = 0;
            for (int j = i; j < n; j++) {
                used += d[j];
                if (used > energy) break;
                best = Math.max(best, j - i + 1);
            }
        }
        System.out.println(best);
    }
}
