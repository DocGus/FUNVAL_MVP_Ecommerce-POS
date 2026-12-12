import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return `
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>FUNVAL | POS & E-commerce</title>

          <style>
            * {
              box-sizing: border-box;
            }

            body {
              margin: 0;
              min-height: 100vh;
              display: flex;
              justify-content: center;
              align-items: center;
              background: #f8f7fc;
              font-family: Arial, sans-serif;
            }

            main {
              width: 100%;
              max-width: 1100px;
              padding: 20px;
              text-align: center;
            }

            img {
              display: block;
              width: 100%;
              height: auto;
              border-radius: 10px;
            }

            footer {
              margin-top: 18px;
              color: #625b75;
              font-size: 14px;
            }

            a {
              color: #59339a;
              font-weight: bold;
              text-decoration: none;
            }

            a:hover {
              text-decoration: underline;
            }
          </style>
        </head>

        <body>
          <main>
            <img
              src="/images/landing-page.png"
              alt="FUNVAL POS y E-commerce. Frontend en construcción."
            >

            <footer>
              Backend desarrollado con NestJS y PostgreSQL.
              <br><br>
              <a href="/docs">Consultar documentación de la API (Swagger)</a>
            </footer>
          </main>
        </body>
      </html>
    `;
  }
}