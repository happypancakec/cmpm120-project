class Start extends Scene {
    create() {
        console.log("storyData", this.engine.storyData);

        // inventory for lock/key puzzle
        this.engine.inventory = [];

        // state flags for multi-step puzzle
        this.engine.state = {
            heardRadioClue: false,
            pressedMerrillButton: false,
            openedCase: false
        };

        this.engine.setTitle(this.engine.storyData.Title);
        this.engine.addChoice("Begin the story");
    }

    handleChoice() {
        this.engine.gotoScene(Location, this.engine.storyData.InitialLocation);
    }
}

class Location extends Scene {
    create(key) {
        this.key = key;
        let locationData = this.engine.storyData.Locations[key];

        this.engine.show("<h3>" + key + "</h3>");
        this.engine.show(locationData.Body);

        // ITEM / KEY
        if (locationData.Item) {
            let itemName = locationData.Item.Name;

            if (!this.engine.inventory.includes(itemName)) {
                this.engine.addChoice("Take " + itemName, {
                    action: "take",
                    item: locationData.Item
                });
            }
        }

        // SPECIAL MECHANISM
        if (locationData.Mechanism) {
            this.engine.addChoice(locationData.Mechanism.ActionText, {
                action: "mechanism",
                mechanism: locationData.Mechanism
            });
        }

        // SPECIAL PUZZLE ITEM REWARD
        if (locationData.PuzzleReward) {
            let rewardName = locationData.PuzzleReward.Name;

            if (!this.engine.inventory.includes(rewardName)) {
                this.engine.addChoice(locationData.PuzzleReward.ActionText, {
                    action: "puzzleReward",
                    reward: locationData.PuzzleReward
                });
            }
        }

        // NORMAL MOVEMENT CHOICES
        if (locationData.Choices && locationData.Choices.length > 0) {
            for (let choice of locationData.Choices) {
                this.engine.addChoice(choice.Text, {
                    action: "move",
                    choice: choice
                });
            }
        } else {
            this.engine.addChoice("The end.");
        }
    }

    handleChoice(data) {
        if (!data) {
            this.engine.gotoScene(End);
            return;
        }

        // TAKE ITEM
        if (data.action === "take") {
            let item = data.item;

            this.engine.inventory.push(item.Name);
            this.engine.show("> You take the " + item.Name + ".");
            this.engine.show(item.TakeMessage);

            this.engine.gotoScene(Location, this.key);
            return;
        }

        // USE MECHANISM
        if (data.action === "mechanism") {
            let mechanism = data.mechanism;

            this.engine.show("> " + mechanism.ActionText);

            if (mechanism.Type === "radio") {
                let messages = mechanism.Messages;
                let randomIndex = Math.floor(Math.random() * messages.length);
                this.engine.show(messages[randomIndex]);
                this.engine.state.heardRadioClue = true;

            } else if (mechanism.Type === "button") {
                this.engine.show(mechanism.Message);
                this.engine.state.pressedMerrillButton = true;

            } else if (mechanism.Type === "case") {
                // multi-step babelfish-style puzzle logic
                if (
                    this.engine.state.heardRadioClue &&
                    this.engine.state.pressedMerrillButton &&
                    this.engine.inventory.includes("maintenance glove")
                ) {
                    this.engine.show("The display case clicks open.");
                    this.engine.state.openedCase = true;
                } else {
                    this.engine.show(mechanism.FailMessage);
                }

            } else {
                this.engine.show("Nothing happens.");
            }

            this.engine.gotoScene(Location, this.key);
            return;
        }

        // PUZZLE REWARD ITEM
        if (data.action === "puzzleReward") {
            let reward = data.reward;

            if (this.engine.state.openedCase) {
                this.engine.inventory.push(reward.Name);
                this.engine.show("> You take the " + reward.Name + ".");
                this.engine.show(reward.TakeMessage);
            } else {
                this.engine.show(reward.LockedMessage);
            }

            this.engine.gotoScene(Location, this.key);
            return;
        }

        // MOVE BETWEEN LOCATIONS
        if (data.action === "move") {
            let choice = data.choice;
            let locationData = this.engine.storyData.Locations[this.key];

            // CAROUSEL: ignore player choice and choose random exit
            if (locationData.Carousel === true) {
                let randomIndex = Math.floor(Math.random() * locationData.Choices.length);
                choice = locationData.Choices[randomIndex];
                this.engine.show("> You try to go one way, but the carousel spins you elsewhere!");
            }

            // if this path is locked, check for the required item
            if (choice.Locked === true) {
                let neededItem = choice.KeyItem;

                if (!this.engine.inventory.includes(neededItem)) {
                    this.engine.show("> " + choice.Text);
                    this.engine.show(choice.LockMessage);
                    this.engine.gotoScene(Location, this.key);
                    return;
                } else {
                    this.engine.show("You swipe the " + neededItem + " and the gate unlocks.");
                }
            }

            this.engine.show("> " + choice.Text);
            this.engine.gotoScene(Location, choice.Target);
            return;
        }

        // fallback
        this.engine.gotoScene(End);
    }
}

class End extends Scene {
    create() {
        this.engine.show("<hr>");
        this.engine.show(this.engine.storyData.Credits);
    }
}

Engine.load(Start, 'myStory.json');