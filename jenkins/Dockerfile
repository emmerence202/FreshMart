
FROM jenkins/jenkins:lts-jdk21



USER root

RUN apt-get update \
    && apt-get install -y docker.io curl \
    && curl -SL https://github.com/docker/compose/releases/download/v2.32.4/docker-compose-linux-x86_64 \
       -o /usr/local/bin/docker-compose \
    && chmod +x /usr/local/bin/docker-compose \
    && usermod -aG root jenkins \
    && rm -rf /var/lib/apt/lists/*




USER jenkins
