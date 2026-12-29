\getenv app_password SAMI_PASSWORD
\getenv api_password GATEWAY_PASSWORD
CREATE ROLE sami_app LOGIN PASSWORD :'app_password';
CREATE ROLE sami_gateway NOINHERIT LOGIN PASSWORD :'api_password';
CREATE ROLE sami_reader NOLOGIN;
GRANT sami_reader TO sami_gateway;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO sami_app;
GRANT CREATE ON DATABASE sami TO sami_app;
