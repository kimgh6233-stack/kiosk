# kingcarrot타로 웹사이트 BGM

- 곡: '밝은 밤하늘 · 재즈' (1분, 끝과 처음이 끊김 없이 이어지는 반복용)
- 확정: 2026-12-17 대표님 선택 (재즈 v2)
- 작곡: 멜로디·화음 진행은 클라우드가 새로 만든 것 (기존 곡을 옮기지 않음)
- 연주 소리: 전부 실제 녹음 악기 샘플

| 악기 | 출처 | 라이선스 | 조건 |
|---|---|---|---|
| 피아노 | Salamander Grand Piano V3, Alexander Holm (sfzinstruments 배포판) | CC BY 3.0 | **출처 표기 필수** |
| 콘트라베이스 | VSCO-2 Community Edition, Versilian Studios (Solo Contrabass 피치카토) | CC0 1.0 | 없음 |
| 드럼 | Virtuosity Drums, Versilian Studios·Virtuosity Musical Instruments (sfzinstruments 배포판) | CC0 1.0 | 없음 |

## 사이트에 넣을 출처 문구 (필수)

```
Piano: Salamander Grand Piano by Alexander Holm (CC BY 3.0)
```

## 파일

- `kingcarrot-tarot-bgm.mp3`: 일반 재생용
- `kingcarrot-tarot-bgm.ogg`: 가벼운 웹용
- `make_bgm.py`: 다시 만들 때 쓰는 생성 코드 (샘플 파일은 저장소에 없음)

## 사이트 넣을 때 주의

- 브라우저는 소리 자동 재생을 막으므로 '음악 켜기' 버튼(기본 꺼짐)으로 시작한다.
- mp3는 반복 이음새에 아주 짧은 틈이 생길 수 있어, 끊김 없는 반복은 Web Audio(AudioBuffer loop)로 재생한다.

## 2026-12-28 교체 (luna-fix5)

- 새 BGM: `tarot-bgm-20261228.mp3` — 인스타 릴스에 쓰는 원본 `downloads/tarot_bgm.mp3`(AI 생성 오르골·피아노, 172.7초)을 웹 루프용으로 가공
  - 앞 0.44초 무음과 끝 페이드아웃을 덜어내고, 76 BPM 비트(0.7895초)에 맞춘 4박자(3.158초) 등파워 크로스페이드로 끊김 없는 루프(162.64초)
  - 44.1kHz 스테레오 MP3 CBR 112kbps(2.28MB), 통합 음량 **-16.0 LUFS**, True Peak **-4.2 dBFS**
  - 재생: `index.html`·`pick.html`의 `bgm/tarot-bgm-20261228.mp3?v=20261228bgm1` (VOL 0.55 ≈ -21.2 LUFS, 말하는 중 DUCK 0.11 ≈ -35 LUFS)
- 이전 파일 `kingcarrot-tarot-bgm.mp3`·`.ogg`는 캐시된 옛 페이지용으로 남겨 둡니다.
