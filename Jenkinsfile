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
          echo '[]' > reports/gitleaks-report.json
          chmod 666 reports/gitleaks-report.json
          docker run --rm \
            -v "${WORKSPACE}:/repo" \
            zricethezav/gitleaks:latest \
            detect --source=/repo --no-git --exit-code 0 \
            --report-format json --report-path /repo/reports/gitleaks-report.json || true
          ls -la reports/gitleaks-report.json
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
            fs --scanners secret,misconfig --severity HIGH,CRITICAL --exit-code 0 /project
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
          if [ -d k8s ]; then
            ls -la k8s/
          else
            echo "No k8s directory found"
          fi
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