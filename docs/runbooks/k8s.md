# Kubernetes (minikube) 환경 실행 가이드

## 사전 준비

```bash
# minikube 설치
brew install minikube

# kubectl 설치
brew install kubectl

# k6 설치
brew install k6
```

## 클러스터 시작

```bash
minikube start --cpus=4 --memory=4096
minikube addons enable metrics-server
```

## 이미지 빌드 (minikube 내부)

```bash
eval $(minikube docker-env)
cd docker
docker build -t infra-lab-demo:latest -f Dockerfile ..
```

## 리소스 배포

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
```

## 앱 접근

```bash
# URL 확인
minikube service demo-app -n infra-lab --url

# 헬스체크
curl $(minikube service demo-app -n infra-lab --url)/health
```

## HPA 적용

```bash
kubectl apply -f k8s/hpa.yaml
```

## 모니터링 명령어

```bash
# Pod 상태
kubectl get pods -n infra-lab -w

# Pod 리소스 사용량
kubectl top pods -n infra-lab

# HPA 상태
kubectl get hpa -n infra-lab -w

# Pod 로그
kubectl logs -n infra-lab -l app=demo-app --tail=50 -f

# Pod 상세 (이벤트, 리소스 등)
kubectl describe pod <pod-name> -n infra-lab
```

## 부하 테스트

```bash
export APP_URL=$(minikube service demo-app -n infra-lab --url)

k6 run -e BASE_URL=$APP_URL load-test/cpu_bound.js
```

## 수동 스케일링

```bash
kubectl scale deployment demo-app -n infra-lab --replicas=4
```

## 정리

```bash
kubectl delete -f k8s/
minikube stop
# 완전 삭제: minikube delete
```
