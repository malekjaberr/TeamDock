# ---------- build ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# نسخ ملفات المشاريع أولاً للاستفادة من كاش restore
COPY TeamDock.sln ./
COPY src/TeamDock.Api/TeamDock.Api.csproj src/TeamDock.Api/
COPY src/TeamDock.Application/TeamDock.Application.csproj src/TeamDock.Application/
COPY src/TeamDock.Domain/TeamDock.Domain.csproj src/TeamDock.Domain/
COPY src/TeamDock.Infrastructure/TeamDock.Infrastructure.csproj src/TeamDock.Infrastructure/
RUN dotnet restore src/TeamDock.Api/TeamDock.Api.csproj

COPY src/ src/
RUN dotnet publish src/TeamDock.Api/TeamDock.Api.csproj \
    -c Release -o /app/publish --no-restore

# ---------- runtime ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

USER $APP_UID
ENTRYPOINT ["dotnet", "TeamDock.Api.dll"]