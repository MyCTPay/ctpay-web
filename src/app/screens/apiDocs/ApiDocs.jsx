import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

export function ApiDocs() {
  return (
    <SwaggerUI
      url="/ctpay-api.openapi.yaml"
      docExpansion="list"
      deepLinking
    />
  );
}
