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
        long[] h = new long[n];
        for (int i = 0; i < n; i++) h[i] = next();
        int[] stack = new int[n];
        int top = 0;
        long lost = 0, total = 0;
        for (int i = n - 1; i >= 0; i--) {
            while (top > 0 && h[stack[top - 1]] <= h[i]) top--;
            if (top > 0) total += stack[top - 1] - i; else lost++;
            stack[top++] = i;
        }
        System.out.println(lost + " " + total);
    }
}
