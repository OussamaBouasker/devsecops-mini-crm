pipeline {
  agent any

  options {
    skipDefaultCheckout(false)
  }

  environment {
    SCANNER_HOME = tool 'SonarScanner'
  }

  stages {
    stage('Secret Scan (Gitleaks)') {
      steps {
        sh '''
          docker run --rm \
            -v "${WORKSPACE}:/repo" \
            zricethezav/gitleaks:latest \
            detect --source=/repo --no-git --exit-code 0 --report-format json --report-path /repo/gitleaks-report.json
        '''
      }
    }

    stage('Filesystem Scan (Trivy)') {
      steps {
        sh '''
          docker run --rm \
            -v "${WORKSPACE}:/project" \
            aquasec/trivy:latest \
            fs --severity HIGH,CRITICAL --exit-code 0 /project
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
  }

  post {
    always {
      archiveArtifacts artifacts: 'gitleaks-report.json', allowEmptyArchive: true
    }
  }
}