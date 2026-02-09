# Phase 3: Kubernetes + HPA (minikube)

## 목표
- K8s의 핵심 오브젝트(Pod, Deployment, Service)를 이해
- Resource request/limit이 스케줄링에 미치는 영향을 이해
- HPA를 설정하고 트래픽에 따라 Pod가 자동 증감하는 것을 관측

## 사전 지식

### K8s 리소스 모델

```
request: "이만큼은 보장해줘" → 스케줄러가 노드 배치 시 사용
limit:   "이 이상은 쓰지 마"  → 초과 시 CPU throttle / OOM Kill

request < 실사용 < limit  → 정상
실사용 > limit             → 문제 (throttle 또는 kill)
request가 너무 높으면      → 노드에 Pod를 적게 배치 (비효율)
request가 너무 낮으면      → 노드 과적, 경합 발생
```

### HPA 동작 원리

```
1. metrics-server가 Pod의 CPU/Memory 사용량 수집 (15초 간격)
2. HPA controller가 목표 사용률과 비교
3. 필요 replicas = ceil(현재 replicas × (현재 사용률 / 목표 사용률))
4. scaleUp/scaleDown 정책에 따라 실행

예시:
  현재 2 Pod, CPU 평균 80%, 목표 60%
  → 필요 replicas = ceil(2 × 80/60) = ceil(2.67) = 3
  → Pod 1개 추가
```

## 환경 설정

### minikube 시작

```bash
# minikube 시작 (리소스 지정)
minikube start --cpus=4 --memory=4096

# metrics-server 활성화 (HPA에 필수)
minikube addons enable metrics-server

# Docker 이미지를 minikube 내부에서 빌드
eval $(minikube docker-env)
cd docker
docker build -t infra-lab-demo:latest -f Dockerfile ..
```

### K8s 리소스 배포

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
```

확인:
```bash
kubectl get pods -n infra-lab
kubectl get svc -n infra-lab

# 앱 접근
minikube service demo-app -n infra-lab --url
```

## 실습 단계

### Step 1: Pod 동작 확인

```bash
# Pod 상태 확인
kubectl get pods -n infra-lab -o wide

# Pod 로그 확인
kubectl logs -n infra-lab -l app=demo-app --tail=20

# Pod 리소스 사용량 확인
kubectl top pods -n infra-lab
```

### Step 2: Resource request/limit 실험

request/limit을 변경하며 동작 차이를 관측한다:

```bash
# Case 1: limit이 너무 낮을 때 (CPU throttle)
# deployment.yaml에서 cpu limit을 100m으로 변경 후 apply
kubectl apply -f k8s/deployment.yaml

# 부하 테스트 후 throttle 확인
kubectl describe pod <pod-name> -n infra-lab
```

### Step 3: 수동 스케일링

```bash
# replicas 1 → 4
kubectl scale deployment demo-app -n infra-lab --replicas=4

# Pod 증가 확인
kubectl get pods -n infra-lab -w

# 부하 테스트: Pod 수에 따른 성능 차이
k6 run -e BASE_URL=$(minikube service demo-app -n infra-lab --url) load-test/cpu_bound.js
```

**관측 포인트**:
- Pod 2개 vs 4개에서 동일 부하의 latency 차이
- 각 Pod의 CPU 사용률 차이 (`kubectl top pods`)

### Step 4: HPA 적용

```bash
kubectl apply -f k8s/hpa.yaml

# HPA 상태 모니터링 (별도 터미널)
kubectl get hpa -n infra-lab -w
```

### Step 5: HPA 스케일 아웃 실험

```bash
# 터미널 1: HPA 모니터링
kubectl get hpa -n infra-lab -w

# 터미널 2: Pod 모니터링
kubectl get pods -n infra-lab -w

# 터미널 3: 부하 투입
k6 run -e BASE_URL=$(minikube service demo-app -n infra-lab --url) load-test/cpu_bound.js
```

**관측 포인트**:
- CPU 사용률이 60% 넘으면 Pod 증가 시작
- Pod가 Ready 되기까지의 시간 (cold start)
- 트래픽 감소 후 Pod 감소까지의 시간 (stabilization window)

### Step 6: HPA 스케일 인 관측

부하 테스트 종료 후:
- `behavior.scaleDown.stabilizationWindowSeconds: 120` → 2분 대기 후 축소
- Pod가 줄어드는 과정 관측

## 핵심 질문

| 질문 | 어디서 답을 찾는가 |
|------|-----------------|
| request와 limit의 차이는? | Step 2에서 직접 실험 |
| HPA가 Pod를 늘리는 기준은? | Step 5에서 HPA events 확인 |
| 스케일 아웃 후에도 latency가 안 줄면? | cold start, readiness probe 대기 시간 |
| 왜 min 2, max 10인가? | 비용 vs 안정성 트레이드오프 |

## Phase 3 완료 체크리스트

- [ ] Pod, Deployment, Service의 관계를 설명할 수 있다
- [ ] request/limit 설정의 의미와 근거를 설명할 수 있다
- [ ] HPA의 동작 원리를 설명할 수 있다 (수식 포함)
- [ ] 스케일 아웃/인 과정을 직접 관측하고 기록했다
- [ ] 실험 리포트 1개 이상 작성 완료
