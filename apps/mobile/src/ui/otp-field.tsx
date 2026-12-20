import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Path } from 'react-native-svg';
import {
  badgePose,
  OTP_CELLS,
  otpMotion,
  PETAL,
  RING_DROP,
  ringPose,
  rowX,
  settleAngle,
} from '@harusi/ui-tokens/otp-motion';
import { readOtp } from '../lib/otp-code';
import { radius, spacing, useColors } from '../lib/theme';
import { Txt } from './kit';

export type OtpStatus = 'idle' | 'busy' | 'success' | 'error';

const CELLS = Array.from({ length: OTP_CELLS }, (_, i) => i);
const GAP = spacing.sm;
const HEIGHT = 56;
const RADIUS = 48;
const native = Platform.OS !== 'web';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

const go = (value: Animated.Value, toValue: number, duration: number) =>
  Animated.timing(value, {
    toValue,
    duration,
    easing: Easing.bezier(0.5, 0, 0.2, 1),
    useNativeDriver: native,
  });

/**
 * Sign-in code boxes (ADR 065). One transparent input covers six drawn boxes, so SMS autofill, paste
 * and the number pad work as on any field. Checking curls the boxes into spinning petals; acceptance
 * closes them into the KadiSasa hexagon. The ring hangs below the row: fade what is under it while
 * `status` is `busy` or `success`.
 */
export function OtpField({
  value,
  onChange,
  label,
  status,
  error,
  announcement,
  locked,
}: {
  value: string;
  onChange: (code: string) => void;
  label: string;
  status: OtpStatus;
  error?: string | null;
  /** Said by the screen reader when it changes. */
  announcement?: string | null;
  locked?: boolean;
}) {
  const c = useColors();
  const reduced = useReducedMotion();
  const input = useRef<TextInput>(null);
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  const deal = useRef(new Animated.Value(0)).current;
  const curl = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const close = useRef(new Animated.Value(0)).current;
  const tick = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    go(deal, 1, otpMotion.dealMs).start();
  }, [deal]);

  useEffect(() => {
    const settle = () =>
      spin.stopAnimation((deg) => {
        spin.setValue(settleAngle(deg));
        go(spin, 0, otpMotion.uncurlMs).start();
      });
    if (status === 'busy') {
      if (reduced) return;
      close.setValue(0);
      tick.setValue(0);
      spin.setValue(0);
      go(curl, 1, otpMotion.curlMs).start();
      Animated.loop(
        Animated.timing(spin, {
          toValue: 360,
          duration: otpMotion.spinMs,
          easing: Easing.linear,
          useNativeDriver: native,
        }),
      ).start();
    } else if (status === 'success') {
      settle();
      if (reduced) {
        curl.setValue(1);
        close.setValue(1);
        tick.setValue(1);
        return;
      }
      Animated.sequence([
        Animated.parallel([go(curl, 1, otpMotion.closeMs / 2), go(close, 1, otpMotion.closeMs)]),
        go(tick, 1, otpMotion.tickMs),
      ]).start();
    } else {
      settle();
      close.setValue(0);
      tick.setValue(0);
      go(curl, 0, otpMotion.uncurlMs).start(({ finished }) => {
        if (!finished || status !== 'error' || reduced) return;
        shake.setValue(0);
        go(shake, 1, otpMotion.shakeMs).start();
      });
    }
  }, [status, reduced, curl, spin, close, tick, shake]);

  useEffect(() => {
    if (status !== 'success' && status !== 'error') return;
    if (status === 'error') input.current?.focus();
    if (!native) return;
    const kind = Haptics.NotificationFeedbackType;
    Haptics.notificationAsync(status === 'success' ? kind.Success : kind.Error).catch(() => {});
  }, [status]);

  useEffect(() => {
    if (announcement) AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);

  const cell = Math.max(0, (width - GAP * (OTP_CELLS - 1)) / OTP_CELLS);

  return (
    <View style={{ gap: spacing.sm, zIndex: 1 }}>
      <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View
          aria-hidden
          style={{
            flexDirection: 'row',
            gap: GAP,
            opacity: curl.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0, 0] }),
            transform: [
              {
                translateX: shake.interpolate({
                  inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
                  outputRange: [0, -6, 6, -4, 3, 0],
                }),
              },
            ],
          }}
        >
          {CELLS.map((i) => {
            const active = focused && status === 'idle' && value.length === i;
            return (
              <Animated.View
                key={i}
                style={{
                  width: cell,
                  height: HEIGHT,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderRadius: radius.input,
                  backgroundColor: c.surface,
                  borderColor:
                    status === 'error'
                      ? c.danger
                      : active
                        ? c.primary
                        : value[i]
                          ? c.muted
                          : c.border,
                  opacity: reduced ? 1 : deal,
                  transform: reduced
                    ? []
                    : [
                        {
                          translateX: deal.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-rowX(i, width, GAP), 0],
                          }),
                        },
                        { scale: deal.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
                      ],
                }}
              >
                <Txt size={24} bold>
                  {value[i] ?? ''}
                </Txt>
              </Animated.View>
            );
          })}
        </Animated.View>

        <View
          pointerEvents="none"
          aria-hidden
          style={{ position: 'absolute', left: width / 2, top: HEIGHT / 2 }}
        >
          {/* A zero-size view at the ring's centre, so the spin turns around it. */}
          <Animated.View
            style={{
              position: 'absolute',
              top: RING_DROP,
              width: 0,
              height: 0,
              transform: [
                {
                  rotate: spin.interpolate({
                    inputRange: [-360, 360],
                    outputRange: ['-360deg', '360deg'],
                  }),
                },
              ],
            }}
          >
            {CELLS.map((i) => {
              const ring = ringPose(i, RADIUS);
              const badge = badgePose(i, RADIUS);
              const curve = {
                inputRange: [i * 0.06, i * 0.06 + 0.7],
                extrapolate: 'clamp' as const,
              };
              const pull = (by: number) =>
                close.interpolate({ inputRange: [0, 1], outputRange: [0, by] });
              return (
                <Animated.View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: -PETAL.width / 2,
                    top: -PETAL.height / 2,
                    width: PETAL.width,
                    height: PETAL.height,
                    borderRadius: PETAL.width / 2,
                    backgroundColor: c.primary,
                    opacity: Animated.multiply(
                      curl.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
                      close.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
                    ),
                    transform: [
                      {
                        translateX: Animated.add(
                          curl.interpolate({
                            ...curve,
                            outputRange: [rowX(i, width, GAP), ring.x],
                          }),
                          pull(badge.x - ring.x),
                        ),
                      },
                      {
                        translateY: Animated.add(
                          curl.interpolate({
                            ...curve,
                            outputRange: [-RING_DROP, ring.y - RING_DROP],
                          }),
                          pull(badge.y - ring.y),
                        ),
                      },
                      {
                        rotate: curl.interpolate({
                          ...curve,
                          outputRange: ['0deg', `${ring.rotate}deg`],
                        }),
                      },
                    ],
                  }}
                />
              );
            })}
          </Animated.View>
          <Animated.View
            style={{
              position: 'absolute',
              left: -54,
              top: RING_DROP - 54,
              width: 108,
              height: 108,
              opacity: close.interpolate({
                inputRange: [0, 0.3, 0.8, 1],
                outputRange: [0, 0, 1, 1],
              }),
              transform: [
                { scale: close.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
              ],
            }}
          >
            <Svg width={108} height={108} viewBox="0 0 108 108">
              <Path
                d="M54 14 88.6 34V74L54 94 19.4 74V34Z"
                fill={c.primary}
                stroke={c.primary}
                strokeWidth={18}
                strokeLinejoin="round"
              />
            </Svg>
            <Animated.View
              style={{
                position: 'absolute',
                opacity: tick,
                transform: [
                  { scale: tick.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                ],
              }}
            >
              <Svg width={108} height={108} viewBox="0 0 108 108">
                <Path
                  d="M36 55l13 13 24-27"
                  fill="none"
                  stroke={c.onPrimary}
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Animated.View>
          </Animated.View>
        </View>

        {/* Stays editable while checking: turning it off would drop the keyboard and bring it back. */}
        <TextInput
          ref={input}
          value={value}
          onChangeText={(text) => {
            if (status === 'busy' || status === 'success') return;
            onChange(readOtp(text));
          }}
          editable={!locked}
          accessibilityLabel={label}
          keyboardType="number-pad"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          importantForAutofill="yes"
          autoFocus
          caretHidden
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            color: 'transparent',
            backgroundColor: 'transparent',
            fontSize: 16,
          }}
        />
      </View>
      {error ? (
        <Txt size={14} color={c.danger}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}
