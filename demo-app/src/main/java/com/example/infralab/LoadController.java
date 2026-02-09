package com.example.infralab;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryMXBean;
import java.lang.management.OperatingSystemMXBean;
import java.util.Map;

@RestController
public class LoadController {

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "ok");
    }

    /**
     * IO bound 시뮬레이션: Thread.sleep으로 대기
     * - 스레드풀 고갈 시 요청 대기 발생
     */
    @GetMapping("/work")
    public Map<String, Object> work(@RequestParam(defaultValue = "10") long ms)
            throws InterruptedException {
        Thread.sleep(ms);
        return Map.of("type", "sleep", "ms", ms);
    }

    /**
     * CPU bound 시뮬레이션: 지정된 시간 동안 CPU 연산
     * - CPU 코어 수 이상의 동시 요청 시 경합 발생
     */
    @GetMapping("/cpu")
    public Map<String, Object> cpu(@RequestParam(defaultValue = "50") long ms) {
        long end = System.nanoTime() + ms * 1_000_000;
        double v = 0;
        while (System.nanoTime() < end) {
            v += Math.sqrt(Math.random());
        }
        return Map.of("type", "cpu", "ms", ms, "checksum", v);
    }

    /**
     * Memory pressure 시뮬레이션: 지정된 크기만큼 메모리 할당
     * - GC pressure 증가 → latency spike
     * - 힙 초과 시 OOM
     */
    @GetMapping("/alloc")
    public Map<String, Object> alloc(@RequestParam(defaultValue = "32") int mb) {
        byte[] arr = new byte[mb * 1024 * 1024];
        arr[0] = 1;
        arr[arr.length - 1] = 1;
        return Map.of("type", "alloc", "mb", mb);
    }

    /**
     * 현재 JVM/시스템 상태를 반환
     * - 부하 테스트 중 상태 확인 용도
     */
    @GetMapping("/status")
    public Map<String, Object> status() {
        MemoryMXBean memBean = ManagementFactory.getMemoryMXBean();
        OperatingSystemMXBean osBean = ManagementFactory.getOperatingSystemMXBean();
        Runtime runtime = Runtime.getRuntime();

        return Map.of(
                "heap_used_mb", memBean.getHeapMemoryUsage().getUsed() / (1024 * 1024),
                "heap_max_mb", memBean.getHeapMemoryUsage().getMax() / (1024 * 1024),
                "available_processors", runtime.availableProcessors(),
                "system_load_average", osBean.getSystemLoadAverage(),
                "active_threads", Thread.activeCount()
        );
    }
}
