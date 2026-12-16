import { Href, Link } from 'expo-router';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import { type ComponentProps } from 'react';

// Omit href from Link props to enforce type safety (Href must be a string)
type Props = Omit<ComponentProps<typeof Link>, 'href'> & { href: Href & string };

// External link component that opens URLs in a native browser on mobile, standard browser on web
export function ExternalLink({ href, ...rest }: Props) {
  return (
    <Link
      target="_blank" // Open in new tab on web
      {...rest}
      href={href}
      onPress={async (event) => {
        if (process.env.EXPO_OS !== 'web') {
          // Prevent native browser default to keep user in app with native in-app browser
          event.preventDefault();
          // Open in in-app browser for better UX (user stays within app context)
          await openBrowserAsync(href, {
            presentationStyle: WebBrowserPresentationStyle.AUTOMATIC, // Automatic presentation style based on platform
          });
        }
      }}
    />
  );
}
