import Animated from 'react-native-reanimated';

// Animated wave emoji component - uses CSS animation to create rotating wave effect
export function HelloWave() {
  return (
    <Animated.Text
      style={{
        fontSize: 28,
        lineHeight: 32,
        marginTop: -6,
        animationName: {
          '50%': { transform: [{ rotate: '25deg' }] }, // Rotate 25deg at 50% of animation
        },
        animationIterationCount: 4, // Play animation 4 times
        animationDuration: '300ms', // Each cycle takes 300ms for snappy greeting feel
      }}>
      👋
    </Animated.Text>
  );
}
