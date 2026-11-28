FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
# root user eken run karanne naha - app ekata hack unath container eke root access ekak naha
RUN groupadd --system app && useradd --system --gid app --no-create-home app
COPY --from=build --chown=app:app /app/target/*.jar app.jar
USER app
ENV APP_TIMEZONE=Asia/Colombo
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
