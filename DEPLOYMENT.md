# Beat Machine - AWS Bedrock Deployment Guide

This guide provides comprehensive instructions for deploying the Beat Machine application to AWS using Bedrock, ECS, and other AWS services.

## 🏗️ Architecture Overview

The deployment consists of:
- **Frontend**: React + TypeScript + Vite application
- **AI Service**: AWS Bedrock with Claude 3 for beat generation
- **Audio Processing**: Web Speech API for transcription (with AWS Transcribe option)
- **Container**: Docker with nginx for serving static files
- **Orchestration**: AWS ECS Fargate for container management
- **Load Balancing**: Application Load Balancer for high availability
- **CI/CD**: GitHub Actions for automated deployment

## 📋 Prerequisites

1. **AWS Account** with appropriate permissions
2. **AWS CLI** installed and configured
3. **Docker** installed
4. **Node.js 18+** and npm
5. **AWS CDK** (optional, for infrastructure as code)

## 🔧 Setup Instructions

### 1. Configure AWS Credentials

```bash
aws configure
# Enter your AWS Access Key ID, Secret Access Key, and region
```

### 2. Set Environment Variables

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Update `.env` with your AWS configuration:

```env
# AWS Configuration for Bedrock
VITE_AWS_REGION=us-east-1
VITE_AWS_ACCESS_KEY_ID=your_aws_access_key_id
VITE_AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
VITE_BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
```

### 3. Enable AWS Bedrock Models

Ensure you have access to Claude 3 models in AWS Bedrock:

1. Go to AWS Bedrock console
2. Navigate to "Model access"
3. Request access to Anthropic Claude models
4. Wait for approval (usually instant for Claude 3)

## 🚀 Deployment Options

### Option 1: Quick Deployment Script

Use the provided deployment script for a streamlined deployment:

```bash
./scripts/deploy.sh
```

This script will:
- Build the Docker image
- Push to ECR
- Update ECS service
- Wait for deployment completion

### Option 2: Manual Deployment

#### Step 1: Build and Push Docker Image

```bash
# Build the image
docker build -t beat-machine .

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Create ECR repository (if not exists)
aws ecr create-repository --repository-name beat-machine --region us-east-1

# Tag and push
docker tag beat-machine:latest ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/beat-machine:latest
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/beat-machine:latest
```

#### Step 2: Deploy Infrastructure with CDK

```bash
cd infrastructure/cdk
npm install
npm run build
npm run deploy
```

#### Step 3: Deploy with GitHub Actions

1. Set up GitHub Secrets:
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`

2. Push to main branch to trigger deployment

### Option 3: Infrastructure as Code (CDK)

The CDK stack includes:
- VPC with public and private subnets
- ECS Cluster with Fargate
- Application Load Balancer
- ECR Repository
- IAM roles with Bedrock permissions
- CloudWatch logging
- Auto-scaling configuration

Deploy the infrastructure:

```bash
cd infrastructure/cdk
npm install
cdk bootstrap  # First time only
cdk deploy
```

## 🔐 Security Configuration

### IAM Permissions

The application requires the following AWS permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream"
      ],
      "Resource": [
        "arn:aws:bedrock:*::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "transcribe:StartTranscriptionJob",
        "transcribe:GetTranscriptionJob"
      ],
      "Resource": "*"
    }
  ]
}
```

### Secrets Management

AWS credentials are stored in AWS Secrets Manager for production deployments. The CDK stack automatically creates the necessary secrets.

## 📊 Monitoring and Logging

### CloudWatch Integration

- **Logs**: Application logs are sent to CloudWatch Logs
- **Metrics**: ECS service metrics and custom application metrics
- **Alarms**: Auto-scaling based on CPU and memory utilization

### Health Checks

- **Container Health**: Docker health check on `/health` endpoint
- **Load Balancer Health**: ALB health checks ensure service availability
- **ECS Service Health**: Service-level health monitoring

## 🔄 CI/CD Pipeline

The GitHub Actions workflow includes:

1. **Test Stage**:
   - Lint checking
   - TypeScript compilation
   - Build verification

2. **Deploy Stage**:
   - Docker image building
   - ECR push
   - ECS service update
   - Deployment verification

## 🐛 Troubleshooting

### Common Issues

1. **Bedrock Access Denied**:
   - Ensure model access is enabled in Bedrock console
   - Verify IAM permissions

2. **ECS Service Fails to Start**:
   - Check CloudWatch logs for container errors
   - Verify environment variables
   - Ensure health check endpoint is accessible

3. **Build Failures**:
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Review TypeScript compilation errors

### Debugging Commands

```bash
# Check ECS service status
aws ecs describe-services --cluster beat-machine-cluster --services beat-machine-service

# View CloudWatch logs
aws logs tail /ecs/beat-machine --follow

# Check container health
docker exec -it CONTAINER_ID curl http://localhost:80/health
```

## 📈 Scaling and Performance

### Auto Scaling Configuration

The deployment includes auto-scaling based on:
- CPU utilization (target: 70%)
- Memory utilization (target: 80%)
- Min capacity: 1 task
- Max capacity: 10 tasks

### Performance Optimization

- **CDN**: Consider adding CloudFront for global distribution
- **Caching**: Implement Redis for session management
- **Database**: Add RDS for persistent data storage

## 💰 Cost Optimization

### AWS Bedrock Costs

- Claude 3 Sonnet: ~$3 per 1M input tokens, ~$15 per 1M output tokens
- Monitor usage through AWS Cost Explorer
- Consider using Claude 3 Haiku for cost-sensitive workloads

### ECS Costs

- Fargate pricing based on vCPU and memory allocation
- Use Spot instances for development environments
- Implement proper auto-scaling to avoid over-provisioning

## 🔄 Updates and Maintenance

### Rolling Updates

ECS supports rolling updates with zero downtime:
- New task definition is deployed gradually
- Health checks ensure service availability
- Automatic rollback on deployment failures

### Backup and Recovery

- ECR images are automatically versioned
- Infrastructure is defined as code (CDK)
- Database backups (if using RDS)

## 📞 Support

For deployment issues:
1. Check CloudWatch logs
2. Review ECS service events
3. Verify AWS service quotas
4. Contact AWS support for service-specific issues

---

## 🎯 Quick Start Checklist

- [ ] AWS CLI configured
- [ ] Docker installed
- [ ] Environment variables set
- [ ] Bedrock model access enabled
- [ ] ECR repository created
- [ ] ECS cluster deployed
- [ ] Load balancer configured
- [ ] GitHub secrets configured
- [ ] Deployment tested

Happy deploying! 🚀