import { Amplify } from "aws-amplify";
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito";
import { sessionStorage } from "aws-amplify/utils";

Amplify.configure(
  {
    Auth: {
      Cognito: {
        userPoolId:
          process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID!,
        userPoolClientId:
          process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID!,
      },
    },
  },
  { ssr: true }
);

// Store Cognito authentication tokens for the browser session.
cognitoUserPoolsTokenProvider.setKeyValueStorage(sessionStorage);
