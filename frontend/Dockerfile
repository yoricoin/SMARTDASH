FROM node:22-alpine

WORKDIR /app

# Copy dependency configs
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

EXPOSE 3000

# Set Node environment variables
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["npm", "run", "dev"]
