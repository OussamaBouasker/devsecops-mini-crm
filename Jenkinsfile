pipeline {
  agent any

  environment {
    SCANNER_HOME = tool 'SonarScanner'
  }

  stages {
    stage('Secret Scan (Gitleaks)') {
      steps {
        sh '''
          mkdir -p reports
          docker run --rm \
            -u "$(id -u):$(id -g)" \
            -v "${WORKSPACE}:/repo" \
            zricethezav/gitleaks:latest \
            detect --source=/repo --no-git --exit-code 0 \
            --report-format json --report-path /repo/reports/gitleaks-report.json || true
          ls -la reports/
        '''
      }
    }

    stage('Filesystem Scan (Trivy)') {
      steps {
        sh '''
          docker run --rm \
            -v "${WORKSPACE}:/project" \
            -v trivy_cache:/root/.cache \
            aquasec/trivy:latest \
            fs --scanners vuln,secret,misconfig --severity HIGH,CRITICAL --exit-code 0 /project
        '''
      }
    }

    stage('SonarQube Analysis') {
      steps {
        withSonarQubeEnv('SonarQube') {
          sh "${SCANNER_HOME}/bin/sonar-scanner"
        }
      }
    }

    stage('Validate K8s Manifests') {
      steps {
        sh '''
          test -d k8s && ls -la k8s/ || echo "No k8s directory found"
        '''
      }
    }
  }

  post {
    always {
      archiveArtifacts artifacts: 'reports/gitleaks-report.json', allowEmptyArchive: true
    }
  }
}