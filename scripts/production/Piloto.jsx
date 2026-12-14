import React from 'react';
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
  interpolate,
  spring,
} from 'remotion';

const mint = '#62ffca',
  orange = '#ff9676',
  ink = '#08151f';
const ease = (f, at) => spring({ frame: f - at, fps: 30, config: { damping: 19, stiffness: 105 } });
function Studio({ receipt }) {
  const f = useCurrentFrame();
  const start = receipt ? [6, 78, 133] : [36, 76, 113];
  const reveal = ease(f, 193);
  const rows = ['Pintura látex', 'Rodillo profesional', 'Brocha de cerda'];
  const prices = [128, 18, 12];
  const count = receipt
    ? Math.round(
        158 *
          interpolate(f, [191, 219], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
      )
    : 0;
  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse at 74% 70%,#10434a 0%,#0a1b29 48%,#060f19)',
        color: '#f9faf4',
        fontFamily: 'Arial, sans-serif',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(#ffffff22 1.4px, transparent 1.5px)',
          backgroundSize: '32px 32px',
          transform: 'translateY(' + f * 0.09 + 'px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 86,
          left: 120,
          color: mint,
          fontSize: 31,
          fontWeight: 700,
          letterSpacing: 6,
        }}
      >
        XAPIENSYS　 /　 LAB
      </div>
      <div style={{ position: 'absolute', right: 120, top: 86, fontSize: 30, letterSpacing: 6 }}>
        SIMULACIÓN
      </div>
      <div
        style={{
          position: 'absolute',
          top: 322,
          left: 128,
          fontSize: 112,
          fontWeight: 800,
          letterSpacing: -4,
          lineHeight: 1.04,
          transform: 'translateY(' + (1 - ease(f, 0)) * 80 + 'px)',
        }}
      >
        {receipt ? 'La suma' : 'Un pedido'}
        <br />
        <span style={{ color: receipt ? mint : orange }}>
          {receipt ? 'paso a paso' : 'por mensaje'}
        </span>
        <div
          style={{
            fontSize: 38,
            marginTop: 54,
            letterSpacing: 0,
            fontWeight: 400,
            lineHeight: 1.5,
            color: '#bed6d6',
          }}
        >
          {receipt ? 'Precios de ejemplo en soles' : 'Una ferretería · Tres productos'}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          right: 125,
          top: 203,
          width: 778,
          height: 650,
          boxSizing: 'border-box',
          background: receipt ? '#f5f2e8' : '#122c3a',
          color: receipt ? ink : '#fff',
          boxShadow: '0 36px 76px #0007',
          borderRadius: 36,
          padding: '55px 50px',
          transform:
            'perspective(1600px) rotateY(' +
            (-10 + f * 0.035) +
            'deg) translateY(' +
            Math.sin(f / 38) * 11 +
            'px) scale(' +
            (0.96 + f * 0.00018) +
            ')',
        }}
      >
        <div style={{ fontSize: 35, fontWeight: 700, letterSpacing: 4, marginBottom: 40 }}>
          {receipt ? 'DETALLE ACTUALIZADO' : 'PEDIDO INICIAL'}
        </div>
        {rows.map((name, i) => {
          const k = ease(f, start[i]);
          return (
            <div
              key={name}
              style={{
                marginTop: 16,
                height: 96,
                padding: '0 28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderRadius: 17,
                background: receipt ? '#e0e5df' : '#204451',
                fontSize: 40,
                opacity: k,
                transform: 'translateX(' + (1 - k) * 72 + 'px)',
              }}
            >
              <span>{name}</span>
              <b style={{ color: receipt ? '#08685b' : mint }}>
                {receipt ? 'S/ ' + prices[i] : '× ' + [2, 2, 1][i]}
              </b>
            </div>
          );
        })}
        <div
          style={{
            marginTop: 42,
            borderTop: '2px dashed #789090',
            paddingTop: 22,
            fontSize: 49,
            fontWeight: 700,
            opacity: receipt ? reveal : ease(f, 144),
            color: receipt ? ink : orange,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          {receipt ? 'Total' : 'Corrección entrante'}
          <span>{receipt ? 'S/ ' + count : '•••'}</span>
        </div>
      </div>
      <div
        style={{
          height: 5,
          background: mint,
          width: (1670 * f) / (receipt ? 267 : 186),
          position: 'absolute',
          bottom: 77,
          left: 125,
        }}
      />
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <>
    <Composition
      id="Mensaje"
      component={Studio}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={186}
      defaultProps={{ receipt: false }}
    />
    <Composition
      id="Cuenta"
      component={Studio}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={267}
      defaultProps={{ receipt: true }}
    />
  </>
));
