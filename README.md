# Immersive and Realistic Views
### A visual enhancement module for Foundry Virtual Tabletop

**Module ID:** `immersive-and-realistic-views`

## About the Project

Immersive and Realistic Views is a visual enhancement module for Foundry Virtual Tabletop. Its goal is to make exploration, character perception, and atmospheric scenes feel more immersive and believable during gameplay.

In many tabletop roleplaying sessions, vision is handled primarily through simple lighting and visibility rules. While these systems work well mechanically, they do not always convey how a character actually experiences their surroundings.

This project aims to bridge that gap by introducing additional visual effects that simulate different ways of perceiving the world.

Whether a character is struggling to see through darkness, relying on an enhanced sense of perception, or using tremorsense to detect movement nearby, the module provides additional visual feedback to help bring these experiences to life.

The intention is not to replace Foundry's existing vision or lighting systems, but to build upon them and offer Game Masters and players more atmospheric possibilities.

## Features

### Realistic View

Realistic View introduces visual effects that create a more natural representation of a character's field of vision.

It includes a token-centred dissolve effect with configurable pixelation. The pixel block size can be adjusted between minimum and maximum values, allowing the visual effect to range from subtle distortion to a more pronounced loss of detail.

An additional soft vision boundary can be enabled and configured independently. Its inward width and black opacity can be adjusted to create a gradual transition at the edge of a character's visible area.

### Immersive View

Immersive View adds another layer of visual atmosphere to the game. It operates independently of the Darkness effect, allowing different visual effects to be combined or used separately.

### Darkness

The Darkness effect provides additional control over how characters experience areas with limited visibility.

Its onset and intensity can be configured independently, giving Game Masters more flexibility when creating dark, threatening, or visually restrictive environments.

### Blur

The Blur system introduces configurable visual distortion outside the selected tokens' normal vision ranges.

Its settings include:
- Blur strength.
- Blur radius.
- Fade distance.

The effect gradually influences the surrounding screen while remaining inactive within the selected tokens' nominal vision ranges.

This helps distinguish clearly visible surroundings from areas beyond a character's normal perception.

### Native Vision and Detection Modes

The module integrates with Foundry's existing token vision system.

Users can configure:
- Vision enabled or disabled.
- Native Vision Mode.
- Native Vision Range.
- Available detection modes.

Detection modes are retrieved directly from Foundry's detection mode registry. Foundry's basic sight handling remains under the control of the core system.

Changes to vision settings are applied directly to the selected TokenDocuments.

### Echo – Tremorsense

When a selected token uses Tremorsense as its Vision Mode, an additional Echo option becomes available.

When activated, Echo provides a visual pulse that expands outward from the token, creating a sonar-like representation of its surroundings.


<img width="3440" height="1440" alt="grafik" src="https://github.com/user-attachments/assets/0f477f8c-7474-42dc-b551-fd7432e675c3" />

