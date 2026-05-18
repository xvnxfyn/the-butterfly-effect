from app import db
from datetime import datetime

class Node(db.Model):
    __tablename__ = 'nodes'

    id         = db.Column(db.Integer, primary_key=True)
    title      = db.Column(db.String(200), nullable=False)
    description= db.Column(db.Text, nullable=True)
    date       = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    node_type  = db.Column(db.String(20), nullable=False, default='neutral')  # positive | negative | neutral
    pos_x      = db.Column(db.Float, default=300.0)
    pos_y      = db.Column(db.Float, default=200.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Outgoing connections (this node → other nodes)
    effects = db.relationship(
        'Connection',
        foreign_keys='Connection.source_id',
        backref='source',
        lazy='dynamic',
        cascade='all, delete-orphan'
    )
    # Incoming connections (other nodes → this node)
    causes = db.relationship(
        'Connection',
        foreign_keys='Connection.target_id',
        backref='target',
        lazy='dynamic',
        cascade='all, delete-orphan'
    )

    def to_dict(self):
        return {
            'id':          self.id,
            'title':       self.title,
            'description': self.description,
            'date':        self.date.isoformat(),
            'node_type':   self.node_type,
            'pos_x':       self.pos_x,
            'pos_y':       self.pos_y,
            'created_at':  self.created_at.isoformat(),
            'effect_count': self.effects.count(),
            'cause_count':  self.causes.count(),
        }


class Connection(db.Model):
    __tablename__ = 'connections'

    id          = db.Column(db.Integer, primary_key=True)
    source_id   = db.Column(db.Integer, db.ForeignKey('nodes.id'), nullable=False)
    target_id   = db.Column(db.Integer, db.ForeignKey('nodes.id'), nullable=False)
    label       = db.Column(db.String(200), nullable=True)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id':        self.id,
            'source_id': self.source_id,
            'target_id': self.target_id,
            'label':     self.label,
        }
