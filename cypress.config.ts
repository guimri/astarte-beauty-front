import { defineConfig } from 'cypress'

export default defineConfig({
  projectId: '5ciajg',
  e2e: {
    baseUrl: 'http://localhost:5173',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    viewportWidth: 1280,
    viewportHeight: 800,
    expose: {
      apiUrl: 'http://localhost:8080',
    },
  },
})