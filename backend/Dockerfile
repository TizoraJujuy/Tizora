FROM eclipse-temurin:17-jdk-jammy AS build
WORKDIR /build

COPY backend/mvnw backend/pom.xml ./
COPY backend/.mvn/ .mvn/
COPY backend/src/main/ src/main/
RUN ./mvnw -B -ntp -Dmaven.test.skip=true package

FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

RUN groupadd --system tizora && useradd --system --gid tizora tizora
COPY --from=build /build/target/backend-*.jar /app/app.jar
COPY blockchain/client/idl/tizora_program.json /app/idl/tizora_program.json

ENV PORT=10000 \
    SOLANA_IDL_PATH=/app/idl/tizora_program.json
EXPOSE 10000

USER tizora
CMD ["java", "-jar", "/app/app.jar"]
