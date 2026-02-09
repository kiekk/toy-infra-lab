# Phase 4: AWS 배포 (EKS)

## 목표
- 로컬에서 검증한 설정을 실제 클라우드에 배포
- ALB + EKS 아키텍처 구성
- CloudWatch 기반 모니터링
- 비용을 인식하며 운영

## 사전 조건
- Phase 1~3 완료 (로컬에서 충분한 실험 경험)
- AWS 계정 (프리 티어 or 예산 설정 필수)
- AWS CLI, eksctl, kubectl 설치

## 비용 주의

```
⚠️ EKS 클러스터: ~$0.10/hour ($72/month)
⚠️ EC2 워커 노드: t3.medium 2대 기준 ~$60/month
⚠️ ALB: ~$16/month + 트래픽 비용

→ 실험 후 반드시 리소스 정리
→ 하루 실험 기준 ~$5 이내 가능 (빠르게 만들고 빠르게 삭제)
```

## 아키텍처

```
Client → Route53 → ALB → EKS Cluster
                          ├── Pod 1
                          ├── Pod 2
                          └── Pod N (HPA)

CloudWatch ← metrics-server
```

## 실습 단계

### Step 1: EKS 클러스터 생성

```bash
eksctl create cluster \
  --name infra-lab \
  --region ap-northeast-2 \
  --nodegroup-name workers \
  --node-type t3.medium \
  --nodes 2 \
  --nodes-min 1 \
  --nodes-max 3 \
  --managed
```

### Step 2: ECR에 이미지 푸시

```bash
# ECR 리포지토리 생성
aws ecr create-repository --repository-name infra-lab-demo --region ap-northeast-2

# 로그인
aws ecr get-login-password --region ap-northeast-2 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.ap-northeast-2.amazonaws.com

# 빌드 & 푸시
docker build -t infra-lab-demo:latest -f docker/Dockerfile .
docker tag infra-lab-demo:latest <account-id>.dkr.ecr.ap-northeast-2.amazonaws.com/infra-lab-demo:latest
docker push <account-id>.dkr.ecr.ap-northeast-2.amazonaws.com/infra-lab-demo:latest
```

### Step 3: K8s 리소스 배포

deployment.yaml의 이미지를 ECR 경로로 변경 후:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/hpa.yaml
```

### Step 4: ALB Ingress 설정

```bash
# AWS Load Balancer Controller 설치
# (eksctl addon 또는 helm으로 설치)

# Ingress 리소스 적용
kubectl apply -f k8s/ingress.yaml
```

### Step 5: 부하 테스트 (외부에서)

```bash
k6 run -e BASE_URL=http://<alb-dns-name> load-test/cpu_bound.js
```

**Phase 3과 다른 관측 포인트**:
- ALB의 요청 분배 확인 (각 Pod에 균등하게 가는가?)
- 네트워크 latency 추가분 (로컬 vs 클라우드)
- CloudWatch에서 메트릭 확인

### Step 6: CloudWatch 모니터링

확인할 지표:
- EKS > Pod CPU/Memory
- ALB > RequestCount, TargetResponseTime, HTTP 5xx
- EC2 > CPUUtilization (워커 노드)

### Step 7: 비용 분석

실험 후 AWS Cost Explorer에서 확인:
- 어떤 서비스가 비용의 대부분인가?
- 노드 수를 줄이면 얼마나 절감되는가?
- Spot Instance를 쓰면?

## 리소스 정리 (필수!)

```bash
# K8s 리소스 삭제
kubectl delete -f k8s/

# EKS 클러스터 삭제
eksctl delete cluster --name infra-lab --region ap-northeast-2

# ECR 이미지 삭제
aws ecr delete-repository --repository-name infra-lab-demo --region ap-northeast-2 --force
```

## Phase 3 (minikube) vs Phase 4 (EKS) 비교

| 항목 | minikube | EKS |
|------|----------|-----|
| 비용 | 무료 | 유료 |
| 네트워크 | localhost | 인터넷 경유 |
| 노드 스케일링 | 불가 | ASG로 가능 |
| 로드밸런서 | NodePort | ALB |
| 모니터링 | kubectl top | CloudWatch |
| 실전성 | 학습용 | 프로덕션 수준 |

## Phase 4 완료 체크리스트

- [ ] EKS 클러스터를 생성하고 앱을 배포할 수 있다
- [ ] ALB를 통한 트래픽 분산을 설명할 수 있다
- [ ] CloudWatch에서 핵심 지표를 읽을 수 있다
- [ ] minikube 실험 결과와 EKS 실험 결과의 차이를 설명할 수 있다
- [ ] 비용 구조를 설명할 수 있다
- [ ] 실험 후 리소스를 빠짐없이 정리했다
